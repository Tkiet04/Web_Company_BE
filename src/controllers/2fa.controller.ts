import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { AuthOnlyRequest, AuthWithBody, BodyRequest } from "../types/request";
import * as twoFAService from "../services/2fa.service";
import { sendToken } from "../utils/jwt";
import { SendOtpRequest, VerifyLoginRequest } from "../types/request/2fa";
import { VerifyLoginResponse } from "../types/response/2fa";
import { SendOtpRemoveMethodRequest } from "../services/2fa.service";

export const get2FAStatus = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response) => {
    const result = await twoFAService.get2FAStatus(req);
    res.status(result.statusCode).json(result);
  },
  "2FA_STATUS_ERROR"
);

export const addMethod = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response) => {
    const result = await twoFAService.addMethod(req);
    res.status(result.statusCode).json(result);
  },
  "2FA_ADD_METHOD_ERROR"
);

export const verify = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response) => {
    const result = await twoFAService.verify(req);
    res.status(result.statusCode).json(result);
  },
  "2FA_VERIFY_ERROR"
);

export const disable = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response) => {
    const result = await twoFAService.disable(req);
    res.status(result.statusCode).json(result);
  },
  "2FA_DISABLE_ERROR"
);
export const sendOtpRemoveMethod = catchAsyncErrorWithCode(
  async (req: AuthWithBody<SendOtpRemoveMethodRequest>, res: Response) => {
    const result = await twoFAService.sendOtpRemoveMethod(req);
    res.status(200).json(result);
  },
  "2FA_SEND_OTP_REMOVE_METHOD_ERROR"
);

export const removeMethod = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response) => {
    const result = await twoFAService.removeMethod(req);
    res.status(result.statusCode).json(result);
  },
  "2FA_REMOVE_METHOD_ERROR"
);

export const sendOtp = catchAsyncErrorWithCode(
  async (req: BodyRequest<SendOtpRequest>, res: Response) => {
    const result = await twoFAService.sendOtp(req);
    res.status(result.statusCode).json(result);
  },
  "2FA_SEND_OTP_ERROR"
);

export const verifyLogin = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<VerifyLoginRequest>,
    res: Response<VerifyLoginResponse>
  ) => {
    const { rememberMe } = req.body;
    const result = await twoFAService.verifyLogin(req);
    sendToken(result, 200, res, req, rememberMe);
  },
  "2FA_VALIDATE_LOGIN_ERROR"
);
