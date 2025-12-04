import { BaseResponse } from "./base";
export interface UserSessionResult {
  Id: bigint;
  SessionToken: string;
  DeviceInfo: string | null;
  IpAddress: string | null;
  UserAgent: string | null;
  ExpiresAt: Date | null;
  LastAccessedOn: Date | null;
  RevokedOn: Date | null;
  Status: string | null;
  CreatedOn: Date | null;
  DeviceId?: string | null;
  DeviceType: string | null;
  AppName: string | null;
}
export interface UserWithSessionCount {
  Id: bigint;
  DisplayName: string | null;
  Email: string;
  TotalSessions: number;
  ActiveSessions: number;
}

export type UserWithSessionCountRow = {
  Id: bigint;
  DisplayName: string;
  Email: string;
  TotalSessions: number;
  ActiveSessions: number;
};

export type RevokeAllSessionsResponse = BaseResponse<null>;
