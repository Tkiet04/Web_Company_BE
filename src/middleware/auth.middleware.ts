// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config";
import * as userService from "../services/user.service";
import * as userSessionService from "../services/userSession.service";
import { ResponseHelper } from "../utils/response";
import { getAccessTokenFromCookie, getRefreshTokenFromCookie } from "../utils/jwt";
import { AuthenticatedUser, AuthOnlyRequest } from "../types/request";

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let token;
  let refreshToken;

  // Check for token in Authorization header first
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  // If no token in header, check cookies
  if (!token) {
    token = getAccessTokenFromCookie(req);
  }

  // Get refresh token for session validation
  refreshToken = getRefreshTokenFromCookie(req);

  if (!token) {
    res.status(401).json(ResponseHelper.error("No token provided", "NO_TOKEN"));
    return;
  }

  try {
    // Check for the secret before verifying
    if (!config.jwt.accessTokenSecret) {
      res
        .status(500)
        .json(
          ResponseHelper.error("JWT secret is not configured", "CONFIG_ERROR")
        );
      return;
    }

    // Verify and decode the token
    const decoded = jwt.verify(
      token,
      config.jwt.accessTokenSecret
    ) as JwtPayload;

    const isSessionValid = await userSessionService.validateSession({
      sessionToken: token,
      refreshToken: refreshToken || undefined,
    });
    if (!isSessionValid) {
      res
        .status(401)
        .json(ResponseHelper.error("Session has been revoked", "SESSION_REVOKED"));
      return;
    }

    req.user = {
      id: decoded.user.id,
      name: decoded.user.name,
      email: decoded.user.email,
      status: decoded.user.status,
    } as AuthenticatedUser;

    next();
  } catch (error) {
    res
      .status(401)
      .json(ResponseHelper.error("Invalid or expired token", "TOKEN_EXPIRED"));
    return;
  }
};

export const isAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;

    if (!user) {
      res
        .status(401)
        .json(ResponseHelper.error("User not authenticated", "UNAUTHORIZED"));
      return;
    }

    if (user.status !== "ACT") {
      res
        .status(403)
        .json(
          ResponseHelper.error("Account is not active", "ACCOUNT_INACTIVE")
        );
      return;
    }

    const request = req as AuthOnlyRequest;

    const userWithRoles = await userService.getUserByIdWithRoles(request);

    if (!userWithRoles.data?.roles.some((role) => role.name === "Admin")) {
      res
        .status(403)
        .json(ResponseHelper.error("Admin access required", "ADMIN_REQUIRED"));
      return;
    }

    next();
  } catch (error) {
    res
      .status(500)
      .json(
        ResponseHelper.error(
          "Error checking admin privileges",
          "ADMIN_CHECK_ERROR"
        )
      );
  }
};
