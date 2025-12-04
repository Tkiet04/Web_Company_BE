import { BaseResponse } from "./base";

export interface VerifyLoginResponse {
  token?: string;
  expiresIn: number;
  tokenType: string;
}

export type EmptyResponse = BaseResponse<null>;

export type AddMethodResponse = BaseResponse<{
  qrCode?: string;
  secret?: string;
  token?: string;
}>;

export type Get2FAStatusResponse = BaseResponse<{
  enabled: boolean;
  methods: {
    key: string | null;
    type?: string;
    value: string | null;
    dataType: string | null;
  }[];
}>;

export type SendOtpResponse = BaseResponse<{ token: string }>;
