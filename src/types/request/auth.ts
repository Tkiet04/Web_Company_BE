import { users } from "@prisma/client";
import { Request } from "express";

export interface LoginRequest {
  email?: string;
  userName?: string;
  password: string;
  rememberMe?: boolean;
}

export interface RefreshTokenRequest {
  refreshToken?: string;
}

/**
 * Account activation request body
 */
export interface ActivateAccountRequest {
  token: string;
}

/**
 * Resend activation email request body
 */
export interface ResendActivationEmailRequest {
  email: string;
}

/**
 * Forgot password request body
 */
export interface ForgotPasswordRequest {
  email: string;
}

/**
 * Reset password with token request body
 */
export interface ResetPasswordWithTokenRequest {
  token: string;
  newPassword: string;
}

/**
 * Change password request body
 */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface LoginCredentials {
  email?: string;
  userName?: string;
  password: string;
  rememberMe?: boolean;
}

export interface SessionData {
  userId: string;
  sessionToken: string;
  refreshToken: string;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
  expiresAt: Date;
}

export interface CreateSessionRequest {
  user: users;
  sessionToken: string;
  refreshToken: string;
  req: Request;
  deviceId: string;
  rememberMe?: boolean;
}

export interface AutoLoginRequest extends Request {
  cookies: {
    deviceId?: string;
    refresh_token?: string;
    [key: string]: any;
  };
}
