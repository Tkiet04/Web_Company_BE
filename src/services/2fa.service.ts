import { AuthOnlyRequest, AuthWithBody, BodyRequest } from "../types/request";
import { AppError } from "../utils/AppError";
import { ResponseHelper } from "../utils/response";
import sendMail from "../utils/sendMail";
import crypto from "crypto";
import QRCode from "qrcode";
import jwt from "jsonwebtoken";
import config from "../config";
import { createShortActivationToken } from "../utils/jwt";
import {
  AddMethodRequest,
  RemoveMethodRequest,
  SendOtpRequest,
  VerifyLoginRequest,
  VerifyRequest,
} from "../types/request/2fa";
import {
  AddMethodResponse,
  EmptyResponse,
  Get2FAStatusResponse,
  SendOtpResponse,
} from "../types/response/2fa";
import { BaseResponse } from "../types/response/base";
import speakeasy from "speakeasy";
import {
  TWO_FACTOR_METHODS,
  AUTHENTICATOR_PROVIDERS,
  SETTING_KEYS,
  OTP_CONFIG,
  TOTP_CONFIG,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  EMAIL_TEMPLATES,
  EMAIL_SUBJECTS,
} from "../constant/2fa.constant";
import {
  get2FAStatusRaw,
  findUserByEmail,
  findUserById,
  findAuthenticatorByUserId,
  findActiveAuthenticatorByUserId,
  createAuthenticator,
  updateAuthenticator,
  activateAuthenticator,
  deactivateAuthenticator,
  deactivateAllAuthenticators,
  countActiveAuthenticators,
  createOTPCode,
  findOTPCode,
  markOTPCodeAsUsed,
  upsertAuthenticatorSetting,
  upsert2FAMethodSetting,
  deactivate2FASetting,
  get2FASettingsForUser,
  deactivateMultiple2FASettings,
  upsertAuthenticatorFull,
} from "../db/2fa.db-prisma";

// [review] createBy: req.user.name
export const get2FAStatus = async (
  req: AuthOnlyRequest
): Promise<Get2FAStatusResponse> => {
  const userId = req.user.id;
  const { settings, authenticators } = await get2FAStatusRaw(userId);
  const methods = [];

  for (const setting of settings) {
    if ((setting as any).SettingKey === SETTING_KEYS.TWO_FACTOR_AUTHENTICATOR) {
      // For authenticator, check if there are any active authenticators
      if (authenticators.length > 0) {
        methods.push({
          key: SETTING_KEYS.TWO_FACTOR_AUTHENTICATOR,
          type: AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP,
          value: setting.SettingValue,
          dataType: setting.DataType,
        });
      }
    } else {
      methods.push({
        key: setting.SettingKey,
        value: setting.SettingValue,
        dataType: setting.DataType,
      });
    }
  }

  const enabled = methods.length > 0;
  return ResponseHelper.success(
    { enabled, methods },
    SUCCESS_MESSAGES.STATUS_RETRIEVED
  );
};

export const addMethod = async (
  req: AuthWithBody<AddMethodRequest>
): Promise<AddMethodResponse> => {
  const userId = req.user.id;
  const { method, value } = req.body;
  if (method === TWO_FACTOR_METHODS.AUTHENTICATOR) {
    // Generate secret and QR code for authenticator app
    const isHasAuthenticator = await findAuthenticatorByUserId(userId, AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP);
    
    const secret = generateTOTPSecret(value);
    const qrCode = await generateQRCode(secret, value);
    
    if (isHasAuthenticator) {
      // Update existing authenticator
      await updateAuthenticator(isHasAuthenticator.Id, secret);
    } else {
      // Create new authenticator
      await createAuthenticator(userId, secret);
    }
    
    return ResponseHelper.success(
      { qrCode, secret: secret },
      SUCCESS_MESSAGES.QR_CODE_GENERATED
    );
  } else {
    // Email, SMS, Telegram, Zalo: generate OTP and token
    const user = await findUserById(userId);
    if (!user) throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, 404);
    const activationCode = crypto
      .randomInt(OTP_CONFIG.MIN_VALUE, OTP_CONFIG.MAX_VALUE)
      .toString();
    const { token, activationCode: codeForUser } = createShortActivationToken(
      user,
      activationCode
    );
    const expiresAt = new Date(
      Date.now() + OTP_CONFIG.EXPIRY_MINUTES.SETUP * 60 * 1000
    );
    await createOTPCode(userId, codeForUser, method, expiresAt);
    if (method === TWO_FACTOR_METHODS.EMAIL) {
      // Await the email sending and handle errors
      try {
        await sendMail({
          email: value,
          subject: EMAIL_SUBJECTS.TWO_FACTOR_OTP,
          template: EMAIL_TEMPLATES.TWO_FACTOR_SETUP,
          data: { user: user, otp: codeForUser },
        });
      } catch (error) {
        throw new AppError("Failed to send 2FA email", 500);
      }
    }

    return ResponseHelper.success(
      { token },
      SUCCESS_MESSAGES.VERIFICATION_CODE_SENT
    );
  }
};

export const verify = async (
  req: AuthWithBody<VerifyRequest>
): Promise<EmptyResponse> => {
  const userId = req.user.id;
  const { method, code, token } = req.body;

  if (method === TWO_FACTOR_METHODS.AUTHENTICATOR) {
    // Find secret for authenticator app
    const auth = await findAuthenticatorByUserId(userId, AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP);
    if (!auth || !auth.SecretKey)
      throw new AppError(ERROR_MESSAGES.NO_SECRET_FOUND, 404);
    const verified = speakeasy.totp.verify({
      secret: auth.SecretKey,
      encoding: TOTP_CONFIG.ENCODING,
      token: code,
      window: TOTP_CONFIG.WINDOW,
    });
    if (!verified) throw new AppError(ERROR_MESSAGES.INVALID_CODE, 400);
    // Mark as ACT
    await activateAuthenticator(auth.Id);
    await upsertAuthenticatorSetting(userId);
    return ResponseHelper.success(null, SUCCESS_MESSAGES.CODE_VERIFIED);
  } else {
    if (!token) throw new AppError(ERROR_MESSAGES.MISSING_TOKEN, 400);

    if (!config.jwt.activationSecret)
      throw new AppError(ERROR_MESSAGES.MISSING_ACTIVATION_SECRET, 500);
    let decoded: any;
    try {
      decoded = jwt.verify(token, config.jwt.activationSecret);
    } catch (e) {
      throw new AppError(ERROR_MESSAGES.INVALID_TOKEN, 400);
    }
    // Find OTP by token (Purpose) and code
    const otp = await findOTPCode(userId, code, method);
    if (!otp) throw new AppError(ERROR_MESSAGES.INVALID_OTP, 400);
    if (decoded.activationCode !== code)
      throw new AppError(ERROR_MESSAGES.OTP_MISMATCH, 400);
    await markOTPCodeAsUsed(otp.Id);
    // Mark 2FA method as ACT
    let settingValue = decoded.value;
    if (!settingValue) {
      if (decoded.user && decoded.user.email) {
        settingValue = decoded.user.email;
      } else if (decoded.value) {
        settingValue = decoded.value;
      } else {
        throw new AppError(ERROR_MESSAGES.NO_VALUE_FOUND, 400);
      }
    }
    await update2FAMethod({ userId, method, value: settingValue });
    return ResponseHelper.success(null, SUCCESS_MESSAGES.METHOD_VERIFIED);
  }
};

export const update2FAMethod = async ({
  userId,
  method,
  provider,
  value,
}: {
  userId: string;
  method: string;
  provider?: string;
  value: string;
}) => {
  if (method === TWO_FACTOR_METHODS.AUTHENTICATOR) {
    // Upsert into user_authenticator
    await upsertAuthenticatorFull(userId, "");
    // Upsert into user_setting for 2FA_AUTHENTICATOR
    await upsertAuthenticatorSetting(userId);
  } else {
    // Upsert into user_setting for other 2FA methods
    await upsert2FAMethodSetting(userId, method, value);
  }
};

export const verifyLogin = async (
  req: AuthWithBody<VerifyLoginRequest>
): Promise<any> => {
  const { method, provider, value, code, token } = req.body;
  const userByEmail = await findUserByEmail(value);
  if (!userByEmail) throw new AppError("User not found", 404);
  if (method === TWO_FACTOR_METHODS.AUTHENTICATOR) {
    // Require TOTP code for verification
    if (!code) throw new AppError("Missing code for authenticator", 400);
    const auth = await findActiveAuthenticatorByUserId(userByEmail.Id.toString(), AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP);
    if (!auth || !auth.SecretKey) throw new AppError("No secret found", 404);
    const verified = speakeasy.totp.verify({
      secret: auth.SecretKey,
      encoding: TOTP_CONFIG.ENCODING,
      token: code,
      window: 1,
    });
    if (!verified) throw new AppError("Invalid code", 400);
    return userByEmail;
  } else {
    // For email, sms, telegram, zalo: if no token/code, generate and send OTP + token
    if (!token || !code) {
      throw new AppError("Missing token or code", 400);
      // TODO: Add SMS, Telegram, Zalo sending logic
    } else {
      // Verify OTP and token
      if (!config.jwt.activationSecret)
        throw new AppError("Activation secret not configured", 500);
      let decoded: any;
      try {
        decoded = jwt.verify(token, config.jwt.activationSecret);
      } catch (e) {
        throw new AppError("Invalid or expired token", 400);
      }
      const otp = await findOTPCode(userByEmail.Id.toString(), code, method);
      if (!otp) throw new AppError("Invalid or expired OTP/token", 400);
      if (decoded.activationCode !== code)
        throw new AppError("OTP does not match token", 400);
      await markOTPCodeAsUsed(otp.Id);
      await update2FAMethod({
        userId: userByEmail.Id.toString(),
        method,
        value: decoded.user.email || decoded.value,
      });
      return userByEmail;
    }
  }
};

export const disable = async (req: AuthOnlyRequest): Promise<EmptyResponse> => {
  const userId = req.user.id;

  const list2FAsettingsOfUser = await get2FASettingsForUser(userId);
  const result = await deactivateMultiple2FASettings(
    userId, 
    list2FAsettingsOfUser.map((setting: any) => setting.SettingKey)
  );
  if (result.count !== list2FAsettingsOfUser.length) {
    throw new AppError("Failed to disable 2FA methods", 500);
  }

  // Disable all 2FA user_authenticator (as before)
  await deactivateAllAuthenticators(userId);

  // For demonstration, return the settings in the response
  return ResponseHelper.success(
    null,
    "All 2FA methods disabled and settings fetched"
  );
};

export interface SendOtpRemoveMethodRequest {
  method: string;
  provider?: string;
  code: string;
  token: string;
}
export type SendOtpRemoveMethodResponse = BaseResponse<{
  token?: string | null;
}>;

export const sendOtpRemoveMethod = async (
  req: AuthWithBody<SendOtpRemoveMethodRequest>
): Promise<SendOtpRemoveMethodResponse> => {
  const userId = req.user.id;
  const { method, token } = req.body;
  if (method === TWO_FACTOR_METHODS.AUTHENTICATOR) {
    // For authenticator, do not disable here, just inform client to prompt for OTP
    return ResponseHelper.success(
      { token: token },
      "Please enter the OTP from your authenticator app to remove this method."
    );
  } else {
    // For email, send OTP
    const activationCode = crypto.randomInt(100000, 999999).toString();
    const userInfo = await findUserById(userId);
    if (!userInfo) throw new AppError("User not found", 404);
    const { token, activationCode: codeForUser } = createShortActivationToken(
      userInfo,
      activationCode
    );
    try {
      await sendMail({
        email: userInfo?.Email || "",
        subject: "Your 2FA OTP Code",
        template: "2fa-login-otp",
        data: { user: userInfo, otp: codeForUser },
      });
    } catch (error) {
      throw new AppError("Failed to send OTP email", 500);
    }

    // Save OTP to DB for later verification
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    await createOTPCode(userId, codeForUser, method, expiresAt);
    return ResponseHelper.success(
      { token: token },
      "A verification code has been sent. Please enter the code and token to verify."
    );
  }
};

export const removeMethod = async (
  req: AuthWithBody<RemoveMethodRequest>
): Promise<EmptyResponse> => {
  const userId = req.user.id;
  const { method, provider, code, token } = req.body;
  if (method === TWO_FACTOR_METHODS.AUTHENTICATOR) {
    // Verify OTP from authenticator app
    const user = await findUserById(userId);
    if (!user) throw new AppError("User not found", 404);
    const userAuthenticator = await findActiveAuthenticatorByUserId(userId, AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP);
    if (!userAuthenticator) throw new AppError("Authenticator not found", 404);
    // Get secret
    const secret = userAuthenticator.SecretKey;
    if (!secret) throw new AppError("Authenticator secret not found", 400);
    // Verify OTP
    const speakeasy = require("speakeasy");
    const verified = speakeasy.totp.verify({
      secret: secret,
      encoding: TOTP_CONFIG.ENCODING,
      token: code,
    });
    if (!verified) throw new AppError("Invalid OTP code", 400);
    // Now disable
    await deactivateAuthenticator(userAuthenticator.Id);
    // If no more active authenticators, disable setting
    const user_authenticator = await countActiveAuthenticators(userId);
    if (user_authenticator.length === 0) {
      await deactivate2FASetting(userId, SETTING_KEYS.TWO_FACTOR_AUTHENTICATOR);
    }
    return ResponseHelper.success(null, "2FA authenticator method removed");
  } else {
    // For email, verify OTP and token
    if (!code || !token) throw new AppError("Missing code or token", 400);
    const user = await findUserById(userId);
    if (!user) throw new AppError("User not found", 404);
    if (!config.jwt.activationSecret)
      throw new AppError("Activation secret not configured", 500);
    let decoded: any;
    try {
      decoded = jwt.verify(token, config.jwt.activationSecret);
    } catch (e) {
      throw new AppError("Invalid or expired token", 400);
    }
    const otp = await findOTPCode(userId, code, method);
    if (!otp) throw new AppError("Invalid or expired OTP/token", 400);
    if (decoded.activationCode !== code)
      throw new AppError("OTP does not match token", 400);
    await markOTPCodeAsUsed(otp.Id);
    // Now disable the method
    await deactivate2FASetting(userId, method);
    return ResponseHelper.success(null, "2FA method removed");
  }
};

export const sendOtp = async (
  req: BodyRequest<SendOtpRequest>
): Promise<SendOtpResponse> => {
  const { method, value } = req.body;

  // Generate OTP
  const userByEmail = await findUserByEmail(value);
  if (!userByEmail) throw AppError.notFound("User not found");
  const activationCode = crypto.randomInt(100000, 999999).toString();
  const { token, activationCode: codeForUser } = createShortActivationToken(
    userByEmail,
    activationCode
  );
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
  await createOTPCode(userByEmail.Id.toString(), codeForUser, method, expiresAt);
  // Send OTP asynchronously (email, SMS, etc.)
  if (method === TWO_FACTOR_METHODS.EMAIL) {
    try {
      await sendMail({
        email: value,
        subject: "Your 2FA OTP Code",
        template: "2fa-login-otp",
        data: { user: userByEmail, otp: codeForUser, token: token },
      });
    } catch (error) {
      throw new AppError("Failed to send OTP email", 500);
    }
  }
  // TODO: Add SMS, Telegram, Zalo sending logic
  return ResponseHelper.success(
    { token: token },
    "A verification code has been sent. Please enter the code and token to verify."
  );
};

export const generateTOTPSecret = (userEmail: string): string => {
  return speakeasy.generateSecret({
    name: `${config.app.name} (${userEmail})`,
    issuer: config.app.name,
    length: 32,
  }).base32;
};

export const generateQRCode = async (
  secret: string,
  userEmail: string
): Promise<string> => {
  const otpauthUrl = speakeasy.otpauthURL({
    secret: secret,
    label: userEmail,
    issuer: config.app.name,
    encoding: TOTP_CONFIG.ENCODING,
    digits: 6,
    period: 30,
  });

  return await QRCode.toDataURL(otpauthUrl);
};
