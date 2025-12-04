import { BaseResponse } from "./base";
export interface UserProfile {
    username: string;
    email: string;
    phone: string;
    displayName: string;
    avatarUrl: string;
    isEmailConfirm?: boolean | null;
    isPhoneConfirm?: boolean | null;
    passwordExpiredOn?: Date | null;
  }
export type UploadAvatarResponse = BaseResponse< string | null >;
export type GetAvatarUrlResponse = BaseResponse<string>;
export type GetUserProfileResponse = BaseResponse< UserProfile | null >;
export type UpdateUserProfileResponse = BaseResponse< UserProfile | null >;
