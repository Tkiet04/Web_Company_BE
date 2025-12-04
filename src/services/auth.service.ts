import { users } from "@prisma/client";
import prisma from "../config/prisma.config";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createActivationToken } from "../utils/jwt";
import { AppError } from "../utils/AppError";
import sendMail from "../utils/sendMail";
import crypto from "crypto";
import { get2FAStatus } from "./2fa.service";
import { AutoLoginRequest, LoginCredentials } from "../types/request/auth";
import {
  AutoLoginResponse,
  LoginResponse,
  Method,
} from "../types/response/auth";
import { randomUUID } from "crypto";
import { STATUS } from "../constant";
import * as userSessionService from "./userSession.service";
import {
  getRefreshTokenFromCookie,
  clearAuthCookies,
  generateAccessToken,
  generateRefreshToken,
  accessTokenOptions,
  refreshTokenOptions,
} from "../utils/jwt";
import config from "../config";
import { Request, Response } from "express";
import { userDb } from "../db";

/**
 * Authenticates a user and returns a JWT.
 * @param credentials - The user's email and password.
 * @returns A Promise that resolves to the user object with serializable ID.
 * @throws {AppError} If credentials are invalid or email not confirmed.
 */

export const login = async ({
  email,
  userName,
  password,
}: LoginCredentials): Promise<LoginResponse> => {
  let user: users | null = null;
  if (email) {
    user = await getUserByEmail(email);
    if (!user) {
      throw AppError.notFound("NON_EXISTING_USER");
    }
  }
  if (userName) {
    user = await getUserByUserName(userName);
    if (!user) {
      throw AppError.notFound("NON_EXISTING_USER");
    }
  }
  if (!user || !user.PasswordHash) {
    throw AppError.unauthorized("INVALID_CREDENTIALS");
  }

  await isFailed5Times(user.Id);
  const isPasswordValid = await bcrypt.compare(password, user.PasswordHash);
  if (!isPasswordValid) {
    await updateFailedLoginAttempts(user.Id);
    throw AppError.unauthorized("WRONG_PASSWORD");
  }

  if (!user.IsEmailConfirmed) {
    throw AppError.unauthorized("EMAIL_NOT_ACTIVATED");
  }

  if (user.Status !== STATUS.ACTIVE) {
    throw AppError.forbidden(
      "Tài khoản của bạn không tồn tại!",
      "ACCOUNT_DELETED"
    );
  }
  const status = await get2FAStatus({
    user: { id: user.Id.toString() },
  } as any);

  await userDb.resetFailedLoginAttempts(user.Id);

  if (status.data?.enabled) {
    return { user, require2FA: true, methods: status.data.methods as Method[] };
  } else {
    return { user, require2FA: false };
  }
};

const isFailed5Times = async (userId: bigint) => {
  const is5Times = await userDb.isLoginFailed5Times(userId);
  if (is5Times) {
    throw AppError.forbidden(
      `Tài khoản của bạn đã bị khóa do nhập sai mật khẩu 5 lần!`,
      "LOGIN_ATTEMPTS_EXCEEDED"
    );
  }
};

const updateFailedLoginAttempts = async (userId: bigint) => {
  const failedAttempts = await userDb.updateFailedLoginAttempts(userId);

  if (failedAttempts >= 5) {
    throw AppError.forbidden(
      `Tài khoản của bạn đã bị khóa do nhập sai mật khẩu 5 lần!`,
      "LOGIN_ATTEMPTS_EXCEEDED"
    );
  }
  throw AppError.forbidden(
    `Bạn đã nhập sai mật khẩu lần thứ ${failedAttempts}. Tài khoản sẽ bị khóa sau 5 lần thử.`,
    "WRONG_PASSWORD"
  );
};

/**
 * Gets a user by email address.
 * @param email - The user's email address.
 * @returns A Promise that resolves to the user object.
 * @throws {AppError} If user not found.
 */
export const getUserByEmail = async (email: string): Promise<users | null> => {
  const user: users | null = await prisma.users.findFirst({
    where: { Email: email },
  });

  if (!user) {
    return null;
  }

  return user;
};

export const getUserByUserName = async (
  userName: string
): Promise<users | null> => {
  const normalizedUserName = userName.toLowerCase();
  const user: users | null = await prisma.users.findFirst({
    where: { UserName: normalizedUserName },
  });

  if (!user) {
    return null;
  }

  return user;
};

// Send OTP email
export const sendOtpEmail = async (to: string, otp: string): Promise<void> => {
  if (!to || !otp || typeof otp !== "string") {
    console.error("Lỗi: Email hoặc OTP không hợp lệ", { to, otp });
    throw new AppError("Email và OTP là bắt buộc và phải là chuỗi hợp lệ", 400);
  }

  const user = await prisma.users.findFirst({
    where: { Email: to },
  });

  if (!user) {
    console.error("Lỗi: Không tìm thấy người dùng với email", { to });
    throw new AppError("Không tìm thấy người dùng", 404);
  }

  try {
    const emailData = {
      user: { name: user.UserName || "Người dùng" },
      otp: otp,
      expiration: "5 phút",
    };

    await sendMail({
      email: to,
      subject: "Mã OTP Đặt Lại Mật Khẩu",
      template: "otp-mail",
      data: emailData,
    });
  } catch (error) {
    console.error("❌ Lỗi sendOtpEmail:", error);
    throw new AppError("Không thể gửi email OTP", 500);
  }
};
function validateUserForPasswordReset(user: users | null) {
  if (!user) throw new AppError("Tài khoản không tồn tại", 400);
  switch (user.Status) {
    case "DEL":
      throw new AppError("Tài khoản đã bị xoá", 400);
    case "INA":
      throw new AppError("Tài khoản đã ngừng hoạt động", 400);
    case "SUS":
      throw new AppError("Tài khoản đang tạm khóa", 400);
    case "EXP":
      throw new AppError("Tài khoản đã hết hạn", 400);
    case "ACT":
      break;
    default:
      throw new AppError("Tài khoản chưa được kích hoạt", 400);
  }
}
// Step 1: Xác thực email
export const handleForgotPassword = async (email: string) => {
  const user = await prisma.users.findFirst({ where: { Email: email } });
  validateUserForPasswordReset(user);
  const generateOtp = (): string => {
    return crypto.randomInt(100000, 999999).toString();
  };
  const activationCode = generateOtp();
  const { token } = createActivationToken(user!, activationCode);
  await sendOtpEmail(email, activationCode);

  return { token };
};

// Step 2: Xác minh OTP
export const verifyOtpToken = async (
  token: string,
  code: string
): Promise<string> => {
  try {
    const decoded = jwt.verify(token, process.env.ACTIVATION_SECRET!) as {
      user: { email: string };
      activationCode: string;
    };

    if (decoded.activationCode !== code) {
      throw new AppError("Mã OTP không hợp lệ!", 400);
    }

    return decoded.user.email;
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      throw new AppError("OTP đã hết hạn!", 400);
    }
    if (error.name === "JsonWebTokenError") {
      throw new AppError("Token không hợp lệ!", 400);
    }
    throw error;
  }
};

export const generateResetToken = async (email: string) => {
  const user = await prisma.users.findFirst({
    where: { Email: email },
  });
  if (!user) throw new AppError("Người dùng không tồn tại", 404);

  const token = randomUUID();

  await prisma.user_reset_token.create({
    data: {
      Id: BigInt(Date.now()),
      UserId: user.Id,
      Token: token,
      ExpiresAt: new Date(Date.now() + 1000 * 60 * 15),
      CreatedBy: "system",
    },
  });

  return token;
};

// Step 3: Đặt lại mật khẩu
export const resetUserPassword = async (
  resetToken: string,
  newPassword: string
): Promise<void> => {
  const tokenRecord = await prisma.user_reset_token.findUnique({
    where: { Token: resetToken },
  });

  if (
    !tokenRecord ||
    tokenRecord.Status !== STATUS.ACTIVE ||
    (tokenRecord.ExpiresAt && tokenRecord.ExpiresAt < new Date())
  ) {
    throw new AppError("Reset token không hợp lệ hoặc đã hết hạn", 400);
  }

  const user = await prisma.users.findUnique({
    where: { Id: tokenRecord.UserId },
  });

  if (!user) throw new AppError("Không tìm thấy người dùng!", 404);

  const isSame = await bcrypt.compare(newPassword, user.PasswordHash || "");
  if (isSame) {
    throw new AppError("Mật khẩu mới phải khác mật khẩu cũ!", 400);
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  await prisma.users.update({
    where: { Id: user.Id },
    data: {
      PasswordHash: hashedPassword,
      PasswordSalt: salt,
    },
  });

  await prisma.user_reset_token.update({
    where: { Token: resetToken },
    data: {
      Status: STATUS.EXPIRED,
      UsedOn: new Date(),
    },
  });
};

export const setPasswordWithActivationToken = async (
  token: string,
  password: string
): Promise<void> => {
  const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!) as {
    user: { id: string; email: string; name: string; status: string };
  };

  const user = await prisma.users.findUnique({
    where: { Id: BigInt(decoded.user.id) },
  });

  if (!user) {
    throw AppError.notFound("Không tìm thấy người dùng!");
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  await prisma.users.update({
    where: { Id: BigInt(decoded.user.id) },
    data: {
      PasswordHash: hashedPassword,
      PasswordSalt: salt,
      Status: STATUS.ACTIVE,
      ModifiedOn: new Date(),
    },
  });
};

/**
 * Revokes a specific session by session ID for a user
 * @param userId - The user's ID
 * @param sessionId - The session ID to revoke
 * @throws {AppError} If session not found or not owned by user
 */
export const revokeSessionById = async (
  userId: string,
  sessionId: string
): Promise<void> => {
  const session = await prisma.user_session.findFirst({
    where: {
      Id: BigInt(sessionId),
      UserId: BigInt(userId),
      Status: STATUS.ACTIVE,
    },
  });
  if (!session) {
    throw AppError.notFound("Session not found");
  }
  // Use sessionService to revoke
  await userSessionService.revokeSession({
    sessionToken: session.SessionToken,
    userId,
  });
};

// Helper to issue tokens, create session, and return response
export const issueTokensAndSession = async (
  user: users,
  req: Request,
  deviceId: string
): Promise<AutoLoginResponse> => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await userSessionService.createSession({
    user,
    sessionToken: accessToken,
    refreshToken,
    req,
    deviceId,
  });
  return {
    userId: user.Id?.toString(),
    user,
    accessToken,
    refreshToken,
    setCookies: [
      {
        name: "access_token",
        value: accessToken,
        options: accessTokenOptions,
      },
      {
        name: "refresh_token",
        value: refreshToken,
        options: refreshTokenOptions,
      },
    ],
    message: "Device is trusted for auto-login",
    expiresIn: 3600,
    tokenType: "Bearer",
  };
};

/**
 * Handles auto-login logic for a device and refresh token
 * @param req - Express request object
 * @returns Object with tokens and user info for response
 * @throws {AppError} If device or user not found, or device not trusted
 */
export const autoLogin = async (
  req: AutoLoginRequest,
  res?: Response
): Promise<AutoLoginResponse> => {
  const deviceId = req.cookies?.deviceId;
  if (!deviceId) throw new AppError("DeviceId is required in cookies", 400);
  const refresh_token = getRefreshTokenFromCookie(req);
  let decoded: any = null;
  if (refresh_token) {
    try {
      decoded = jwt.verify(refresh_token, config.jwt.refreshTokenSecret || "");
    } catch (error) {
      decoded = null;
    }
  }

  if (decoded) {
    if (typeof refresh_token === "string") {
      await userSessionService.revokeSessionByRefreshToken({
        refreshToken: refresh_token,
        userId: decoded.user.id,
      });
    }
    if (res) clearAuthCookies(res);
    // Use decoded.user for issuing new tokens
    return issueTokensAndSession(decoded.user, req, deviceId);
  } else {
    const device = await prisma.user_device.findFirst({
      where: { DeviceId: deviceId, Status: { in: [STATUS.ACTIVE, STATUS.INACTIVE] } },
    });
    if (!device) throw AppError.unauthorized("No device found");
    const userId = device.UserId?.toString();
    if (!userId) throw AppError.unauthorized("User not found for device");
    const user = await prisma.users.findUnique({
      where: { Id: BigInt(userId) },
    });
    if (!user) throw AppError.notFound("User not found");
    if (userId) {
      await userSessionService.revokeSessionByUserId(userId);
    }
    if (device.Status === STATUS.INACTIVE) {
      throw AppError.unauthorized("Device is inactive");
    }
    if (device.Status === STATUS.DELETED) {
      throw AppError.unauthorized("Device is deleted");
    }

    return issueTokensAndSession(user, req, deviceId);
  }
};
