import { BaseListRequest } from "./base";

export interface AddDeviceRequest {
  deviceId: string;
  deviceType?: string;
  appName?: string;
}

export interface RevokeDeviceRequest {
  deviceId: string;
}

export interface ValidateSessionRequest {
  sessionToken: string;
  refreshToken?: string;
}

export interface RevokeSessionRequest {
  sessionToken: string;
  userId?: string;
}

export interface RevokeSessionByRefreshToken {
  refreshToken: string;
  userId?: string;
}

export interface GetUserDevicesRequest extends BaseListRequest {
  deviceType?: string;
  appName?: string;
}
