/**
 * 2FA Method Types
 */
export const TWO_FACTOR_METHODS = {
  AUTHENTICATOR: "2FA_AUTHENTICATOR",
  EMAIL: "2FA_EMAIL",
  SMS: "2FA_SMS",
  TELEGRAM: "2FA_TELEGRAM",
  ZALO: "2FA_ZALO",
} as const;

/**
 * Authenticator Provider Types
 */
export const AUTHENTICATOR_PROVIDERS = {
  AUTHENTICATOR_APP: "AUTHENTICATOR_APP",
} as const;

/**
 * 2FA Status Constants
 */
export const TWO_FACTOR_STATUS = {
  ACTIVE: "ACT",
  INACTIVE: "INA",
  PENDING: "PND",
  USED: "USED",
} as const;

/**
 * Setting Keys for 2FA
 */
export const SETTING_KEYS = {
  TWO_FACTOR_AUTHENTICATOR: "2FA_AUTHENTICATOR",
  TWO_FACTOR_EMAIL: "2FA_EMAIL",
  TWO_FACTOR_SMS: "2FA_SMS",
  TWO_FACTOR_TELEGRAM: "2FA_TELEGRAM",
  TWO_FACTOR_ZALO: "2FA_ZALO",
} as const;

/**
 * All 2FA Setting Keys Array
 */
export const ALL_2FA_SETTING_KEYS = [
  SETTING_KEYS.TWO_FACTOR_AUTHENTICATOR,
  SETTING_KEYS.TWO_FACTOR_EMAIL,
  SETTING_KEYS.TWO_FACTOR_SMS,
  SETTING_KEYS.TWO_FACTOR_TELEGRAM,
  SETTING_KEYS.TWO_FACTOR_ZALO,
] as const;

/**
 * OTP Configuration
 */
export const OTP_CONFIG = {
  LENGTH: 6,
  MIN_VALUE: 100000,
  MAX_VALUE: 999999,
  EXPIRY_MINUTES: {
    SETUP: 2,
    LOGIN: 5,
  },
} as const;

/**
 * TOTP Configuration
 */
export const TOTP_CONFIG = {
  SECRET_LENGTH: 32,
  DIGITS: 6,
  PERIOD: 30,
  WINDOW: 1,
  ENCODING: "base32" as const,
} as const;

/**
 * Default Values
 */
export const DEFAULTS = {
  AUTHENTICATOR_PROVIDER: AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP,
  SETTING_VALUE_ENABLED: "yes",
  DATA_TYPE_BOOLEAN: "boolean",
  DATA_TYPE_STRING: "string",
} as const;

/**
 * Error Messages
 */
export const ERROR_MESSAGES = {
  MISSING_METHOD: "Missing method",
  MISSING_CODE: "Missing code",
  MISSING_TOKEN: "Token required for verification",
  MISSING_ACTIVATION_SECRET: "Activation secret not configured",
  INVALID_TOKEN: "Invalid or expired token",
  INVALID_OTP: "Invalid or expired OTP/token",
  OTP_MISMATCH: "OTP does not match token",
  NO_SECRET_FOUND: "No secret found",
  INVALID_CODE: "Invalid code",
  USER_NOT_FOUND: "User not found",
  AUTHENTICATOR_NOT_FOUND: "Authenticator not found",
  AUTHENTICATOR_SECRET_NOT_FOUND: "Authenticator secret not found",
  INVALID_OTP_CODE: "Invalid OTP code",
  NO_VALUE_FOUND: "No value found for 2FA method",
} as const;

/**
 * Success Messages
 */
export const SUCCESS_MESSAGES = {
  STATUS_RETRIEVED: "2FA status retrieved successfully",
  QR_CODE_GENERATED:
    "Scan the QR code and enter the code from your Authenticator app to verify.",
  VERIFICATION_CODE_SENT:
    "A verification code has been sent. Please enter the code and token to verify.",
  CODE_VERIFIED: "2FA code verified and method enabled.",
  METHOD_VERIFIED: "2FA method verified and enabled.",
  ALL_METHODS_DISABLED: "All 2FA methods disabled",
  AUTHENTICATOR_REMOVED: "2FA authenticator method removed",
  METHOD_REMOVED: "2FA method removed",
  ENTER_AUTHENTICATOR_OTP:
    "Please enter the OTP from your authenticator app to remove this method.",
} as const;

/**
 * Email Templates
 */
export const EMAIL_TEMPLATES = {
  TWO_FACTOR_SETUP: "2fa-setup-email",
  TWO_FACTOR_LOGIN: "2fa-login-otp",
} as const;

/**
 * Email Subjects
 */
export const EMAIL_SUBJECTS = {
  TWO_FACTOR_OTP: "Your 2FA OTP Code",
} as const;
