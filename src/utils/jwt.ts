require("dotenv").config();
import { Response, Request } from "express";
import config from "../config";
import jwt from "jsonwebtoken";
import { convertBigIntToString } from "./bigint";
import { users } from "@prisma/client";
import { ResponseHelper } from "./response";
import * as userSessionService from "../services/userSession.service";
import prisma from "../config/prisma.config";
import { generateId } from "./id.generator";
import * as deviceDb from "../db/device.db-prisma";
import { STATUS } from "../constant/status.constant";
interface ITokenOptions {
  expires: Date;
  maxAge: number;
  httpOnly: boolean;
  sameSite: "lax" | "strict" | "none" | undefined;
  secure?: boolean;
}

// Parse environment variables with proper fallback values
const accessTokenExpire = parseInt(
  config.jwt.accessTokenExpire?.toString() || "3600", // 1 hour default
  10
);
const refreshTokenExpire = parseInt(
  config.jwt.refreshTokenExpire?.toString() || "604800", // 7 days default
  10
);

// Remember me token expiration constants
const REMEMBER_ME_REFRESH_TOKEN_EXPIRE = 30 * 24 * 60 * 60; // 30 days
const NORMAL_REFRESH_TOKEN_EXPIRE = 604800; // 7 days

// Options for cookies
export const accessTokenOptions: ITokenOptions = {
  expires: new Date(Date.now() + accessTokenExpire * 1000),
  maxAge: accessTokenExpire * 1000,
  httpOnly: process.env.ENV === "production" ? true : false,
  sameSite: process.env.ENV === "production" ? "none" : "lax",
  secure: process.env.ENV === "production" ? true : false,
};

export const refreshTokenOptions: ITokenOptions = {
  expires: new Date(Date.now() + refreshTokenExpire * 1000),
  maxAge: refreshTokenExpire * 1000,
  httpOnly: process.env.ENV === "production" ? true : false,
  sameSite: process.env.ENV === "production" ? "none" : "lax",
  secure: process.env.ENV === "production" ? true : false,
};

/**
 * Generates refresh token options based on remember me choice
 * @param rememberMe - Whether to use extended expiration
 * @returns Cookie options with appropriate expiration
 */
export const generateRefreshTokenOptions = (rememberMe: boolean = false): ITokenOptions => {
  const maxAge = rememberMe ? REMEMBER_ME_REFRESH_TOKEN_EXPIRE * 1000 : NORMAL_REFRESH_TOKEN_EXPIRE * 1000;
  
  return {
    expires: new Date(Date.now() + maxAge),
    maxAge,
    httpOnly: process.env.ENV === "production" ? true : false,
    sameSite: process.env.ENV === "production" ? "none" : "lax",
    secure: process.env.ENV === "production" ? true : false,
  };
};

/**
 * Creates a clean JWT payload with only essential user information
 * @param user - The serialized user object
 * @returns A clean payload for JWT
 */
const createJwtPayload = (user: users) => {
  return {
    id: user.Id.toString(),
    email: user.Email,
    name: user.UserName,
    status: user.Status,
  };
};

/**
 * Generates access token with proper expiration
 * @param user - User object
 * @returns JWT access token
 */
export const generateAccessToken = (user: users): string => {
  const serializedUser = convertBigIntToString(user);
  const payload = createJwtPayload(serializedUser);

  if (!config.jwt.accessTokenSecret) {
    throw new Error("Access token secret is not configured");
  }

  return jwt.sign({ user: payload }, config.jwt.accessTokenSecret, {
    expiresIn: accessTokenExpire,
  });
};

/**
 * Generates refresh token with proper expiration
 * @param user - User object
 * @param rememberMe - Whether to use extended expiration
 * @returns JWT refresh token
 */
export const generateRefreshToken = (user: users, rememberMe: boolean = false): string => {
  const serializedUser = convertBigIntToString(user);
  const payload = createJwtPayload(serializedUser);

  if (!config.jwt.refreshTokenSecret) {
    throw new Error("Refresh token secret is not configured");
  }

  // Include rememberMe choice in the refresh token payload
  const refreshPayload = {
    ...payload,
    rememberMe,
    tokenType: 'refresh'
  };

  return jwt.sign({ user: refreshPayload }, config.jwt.refreshTokenSecret, {
    expiresIn: rememberMe ? REMEMBER_ME_REFRESH_TOKEN_EXPIRE : NORMAL_REFRESH_TOKEN_EXPIRE,
  });
};

/**
 * Sends tokens to client and creates a session
 * @param user - User object
 * @param statusCode - HTTP status code
 * @param res - Express response object
 * @param req - Express request object (optional, for session creation)
 * @param rememberMe - Whether to use extended token expiration
 */
export const sendToken = async (
  user: users,
  statusCode: number,
  res: Response,
  req?: Request,
  rememberMe: boolean = false
): Promise<void> => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user, rememberMe);
  let deviceId = req?.cookies?.deviceId || "";

  // Create session in database if request object is provided
  if (req) {
    const activeSessions = await prisma.user_session.findMany({
      where: {
        DeviceId: deviceId,
        Status: STATUS.ACTIVE,
      },
    });
    if (activeSessions.length > 0) {
      const sessionIds = activeSessions.map((session) => session.Id);
      await prisma.user_session.updateMany({
        where: {
          Id: { in: sessionIds },
        },
        data: {
          Status: STATUS.REVOKED,
          RevokedOn: new Date(),
        },
      });
    }

    try {
      if (!deviceId) {
        deviceId = generateId();

      }
      await userSessionService.createSession({
        user,
        sessionToken: accessToken,
        refreshToken,
        req,
        deviceId,
        rememberMe, // Pass rememberMe to session creation
      });
    } catch (error) {
      console.error("Failed to create session:", error);
      // Don't fail the login if session creation fails
    }
  }

  // Use different refresh token options based on remember me choice
  const refreshOptions = generateRefreshTokenOptions(rememberMe);
  
  // Set both tokens as httpOnly cookies (more secure)
  res.cookie("refresh_token", refreshToken, refreshOptions);
  res.cookie("access_token", accessToken, accessTokenOptions);

  // Also send access token in response body for client-side storage
  const responseData = {
    accessToken,
    deviceId,
    expiresIn: accessTokenExpire,
    tokenType: "Bearer",
  };

  res
    .status(statusCode)
    .json(
      ResponseHelper.success(responseData, "Login successful", "LOGIN_SUCCESS")
    );
};

export const createAccessRefreshToken = (
  user: users
): {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
} => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  return {
    accessToken,
    refreshToken,
    expiresIn: accessTokenExpire,
    tokenType: "Bearer",
  };
};

/**
 * Verifies and decodes a refresh token
 * @param token - Refresh token to verify
 * @returns Decoded token payload
 */
export const verifyRefreshToken = (token: string): any => {
  if (!config.jwt.refreshTokenSecret) {
    throw new Error("Refresh token secret is not configured");
  }

  return jwt.verify(token, config.jwt.refreshTokenSecret);
};

/**
 * Clears authentication cookies
 * @param res - Express response object
 */
export const clearAuthCookies = (res: Response): void => {
  res.clearCookie("refresh_token", {
    httpOnly: false,
    sameSite: "none",
    secure: true,
  });
  res.clearCookie("access_token", {
    httpOnly: false,
    sameSite: "none",
    secure: true,
  });
};

export const generateActivationToken = (user: users): string => {
  const serializedUser = convertBigIntToString(user);
  const payload = createJwtPayload(serializedUser);

  if (!config.jwt.accessTokenSecret) {
    throw new Error("Access token secret is not configured");
  }

  // Activation tokens should expire in 24 hours
  return jwt.sign({ user: payload }, config.jwt.accessTokenSecret, {
    expiresIn: "24h",
  });
};

/**
 * Gets access token from cookies (for server-side use)
 * @param req - Express request object
 * @returns Access token or null
 */
export const getAccessTokenFromCookie = (req: any): string | null => {
  return req.cookies?.access_token || null;
};

/**
 * Gets refresh token from cookies
 * @param req - Express request object
 * @returns Refresh token or null
 */
export const getRefreshTokenFromCookie = (req: any): string | null => {
  return req.cookies?.refresh_token || null;
};

export const createActivationToken = (
  user: users,
  activationCode: string
): { token: string; activationCode: string } => {
  const payload = {
    user: {
      id: user.Id.toString(),
      email: user.Email,
    },
    activationCode,
  };

  const activationSecret = config.jwt.activationSecret;

  if (!activationSecret) {
    throw new Error("Activation secret is not configured");
  }

  const token = jwt.sign(payload, activationSecret, {
    expiresIn: "5m",
  });

  return { token, activationCode };
};

export const createShortActivationToken = (
  user: users,
  activationCode: string
): { token: string; activationCode: string } => {
  const payload = {
    user: {
      id: user.Id.toString(),
      email: user.Email,
    },
    activationCode,
  };

  const activationSecret = config.jwt.activationSecret;

  if (!activationSecret) {
    throw new Error("Activation secret is not configured");
  }

  const token = jwt.sign(payload, activationSecret, {
    expiresIn: "2m",
  });

  return { token, activationCode };
};
