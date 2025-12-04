export interface BaseTwoFactorRequest {
  method: string;
  provider?: string; // Made optional since we now use unified AUTHENTICATOR_APP type
  value: string;
};
export interface VerifyLoginRequest extends BaseTwoFactorRequest {
  code: string;
  token: string;
  rememberMe?: boolean;
};

export interface SendOtpRequest extends BaseTwoFactorRequest {
};

export type RemoveMethodRequest = BaseTwoFactorRequest & {
  code?: string;
  token?: string;
};

export type VerifyRequest = BaseTwoFactorRequest & {
  code: string;
  token: string;
};

export type AddMethodRequest = BaseTwoFactorRequest & {
  code?: string;
  token?: string;
};