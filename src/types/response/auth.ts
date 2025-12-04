import { users } from "@prisma/client";
import { User } from "./user";

/**
 * Login response data
 */
export interface LoginResponseData {
  user: User;
}

export interface SearchUserResponse {
  id: string;
  UserName: string;
  Email: string;
}
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  status: string;
}

export interface TwoFactorSetupResponse {
  qrCode: string;
  method: "TOTP" | "EMAIL";
}

export interface TwoFactorVerifyResponse {
  success: boolean;
  message: string;
  backupCodes?: string[];
}

export interface TwoFactorLoginResponse {
  success: boolean;
  message: string;
  user?: User;
}

export interface Method {
  key: string;
  provider: string;
  value: string;
  dataType?: string;
}
export interface LoginResponse {
  user: users;
  require2FA: boolean;
  methods?: Method[];
}

export interface AutoLoginResponse {
  userId?: string;
  user?: users;
  accessToken: string;
  refreshToken: string;
  setCookies: Array<{
    name: string;
    value: string;
    options: object;
  }>;
  message: string;
  expiresIn?: number;
  tokenType?: string;
}
