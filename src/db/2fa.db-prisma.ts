import prisma from "../config/prisma.config";
import {
  SETTING_KEYS,
  TWO_FACTOR_STATUS,
  AUTHENTICATOR_PROVIDERS,
  DEFAULTS,
} from "../constant/2fa.constant";
import { generateId } from "../utils/id.generator";

/**
 * Returns raw 2FA settings and authenticators for a user.
 * Optimized to run queries in parallel for better performance.
 */
export const get2FAStatusRaw = async (userId: string) => {
  // Run both queries in parallel for better performance
  try {
    const [settings, authenticators] = await Promise.all([
      prisma.user_setting.findMany({
        where: {
          UserId: BigInt(userId),
          Status: "ACT",
          SettingKey: {
            in: [
              SETTING_KEYS.TWO_FACTOR_AUTHENTICATOR,
              SETTING_KEYS.TWO_FACTOR_EMAIL,
              SETTING_KEYS.TWO_FACTOR_SMS,
              SETTING_KEYS.TWO_FACTOR_TELEGRAM,
              SETTING_KEYS.TWO_FACTOR_ZALO,
            ],
          },
        },
      }),
      prisma.user_authenticator.findMany({
        where: {
          UserId: BigInt(userId),
          Status: TWO_FACTOR_STATUS.ACTIVE,
        },
      }),
    ]);
    return { settings, authenticators };
  } catch (error) {
    console.error("Error getting 2FA status:", error);
    return { settings: [], authenticators: [] };
  }
};

/**
 * Find user by email
 */
export const findUserByEmail = async (email: string) => {
  return await prisma.users.findFirst({
    where: { Email: email },
  });
};

/**
 * Find user by ID
 */
export const findUserById = async (userId: string) => {
  return await prisma.users.findUnique({
    where: { Id: BigInt(userId) },
  });
};

/**
 * Find authenticator by user ID and type
 */
export const findAuthenticatorByUserId = async (
  userId: string,
  authenticatorType: string
) => {
  return await prisma.user_authenticator.findFirst({
    where: {
      UserId: BigInt(userId),
      AuthenticatorType: authenticatorType,
    },
  });
};

/**
 * Find active authenticator by user ID and type
 */
export const findActiveAuthenticatorByUserId = async (
  userId: string,
  authenticatorType: string
) => {
  return await prisma.user_authenticator.findFirst({
    where: {
      UserId: BigInt(userId),
      AuthenticatorType: authenticatorType,
      Status: TWO_FACTOR_STATUS.ACTIVE,
    },
  });
};

/**
 * Create new authenticator
 */
export const createAuthenticator = async (userId: string, secret: string) => {
  return await prisma.user_authenticator.create({
    data: {
      Id: BigInt(generateId()),
      UserId: BigInt(userId),
      AuthenticatorType: AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP,
      SecretKey: secret,
      PairKey: "",
      Status: TWO_FACTOR_STATUS.PENDING,
      CreatedOn: new Date(),
      CreatedBy: userId,
    },
  });
};

/**
 * Update existing authenticator
 */
export const updateAuthenticator = async (
  authenticatorId: bigint,
  secret: string
) => {
  return await prisma.user_authenticator.update({
    where: {
      Id: authenticatorId,
    },
    data: {
      AuthenticatorType: AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP,
      SecretKey: secret,
      Status: TWO_FACTOR_STATUS.PENDING,
    },
  });
};

/**
 * Activate authenticator
 */
export const activateAuthenticator = async (authenticatorId: bigint) => {
  return await prisma.user_authenticator.update({
    where: {
      Id: authenticatorId,
    },
    data: { Status: TWO_FACTOR_STATUS.ACTIVE },
  });
};

/**
 * Deactivate authenticator
 */
export const deactivateAuthenticator = async (authenticatorId: bigint) => {
  return await prisma.user_authenticator.update({
    where: {
      Id: authenticatorId,
    },
    data: { Status: TWO_FACTOR_STATUS.INACTIVE },
  });
};

/**
 * Deactivate all authenticators for user
 */
export const deactivateAllAuthenticators = async (userId: string) => {
  return await prisma.user_authenticator.updateMany({
    where: { UserId: BigInt(userId), Status: TWO_FACTOR_STATUS.ACTIVE },
    data: { Status: TWO_FACTOR_STATUS.INACTIVE },
  });
};

/**
 * Count active authenticators for user
 */
export const countActiveAuthenticators = async (userId: string) => {
  return await prisma.user_authenticator.findMany({
    where: {
      UserId: BigInt(userId),
      Status: TWO_FACTOR_STATUS.ACTIVE,
    },
  });
};

/**
 * Create OTP code
 */
export const createOTPCode = async (
  userId: string,
  code: string,
  purpose: string,
  expiresAt: Date
) => {
  return await prisma.otp_code.create({
    data: {
      Id: BigInt(generateId()),
      UserId: BigInt(userId),
      Code: code,
      Purpose: purpose,
      ExpiresAt: expiresAt,
      Status: TWO_FACTOR_STATUS.PENDING,
      CreatedOn: new Date(),
      CreatedBy: userId,
    },
  });
};

/**
 * Find OTP code by user, code, and purpose
 */
export const findOTPCode = async (
  userId: string,
  code: string,
  purpose: string
) => {
  return await prisma.otp_code.findFirst({
    where: {
      UserId: BigInt(userId),
      Code: code,
      Purpose: purpose,
      Status: TWO_FACTOR_STATUS.PENDING,
    },
  });
};

/**
 * Mark OTP code as used
 */
export const markOTPCodeAsUsed = async (otpId: bigint) => {
  return await prisma.otp_code.update({
    where: { Id: otpId },
    data: { UsedOn: new Date(), Status: TWO_FACTOR_STATUS.USED },
  });
};

/**
 * Upsert 2FA setting for authenticator
 */
export const upsertAuthenticatorSetting = async (userId: string) => {
  return await prisma.user_setting.upsert({
    where: {
      UserId_SettingKey: {
        UserId: BigInt(userId),
        SettingKey: SETTING_KEYS.TWO_FACTOR_AUTHENTICATOR,
      },
    },
    update: {
      SettingValue: DEFAULTS.SETTING_VALUE_ENABLED,
      DataType: DEFAULTS.DATA_TYPE_BOOLEAN,
      Status: TWO_FACTOR_STATUS.ACTIVE,
    },
    create: {
      Id: BigInt(generateId()),
      UserId: BigInt(userId),
      SettingKey: SETTING_KEYS.TWO_FACTOR_AUTHENTICATOR,
      SettingValue: DEFAULTS.SETTING_VALUE_ENABLED,
      DataType: DEFAULTS.DATA_TYPE_BOOLEAN,
      CreatedOn: new Date(),
      CreatedBy: userId,
      Status: TWO_FACTOR_STATUS.ACTIVE,
    },
  });
};

/**
 * Upsert 2FA method setting
 */
export const upsert2FAMethodSetting = async (
  userId: string,
  method: string,
  value: string
) => {
  return await prisma.user_setting.upsert({
    where: {
      UserId_SettingKey: {
        UserId: BigInt(userId),
        SettingKey: method,
      },
    },
    update: {
      SettingValue: value,
      DataType: DEFAULTS.DATA_TYPE_STRING,
      ModifiedOn: new Date(),
      ModifiedBy: userId,
      Status: TWO_FACTOR_STATUS.ACTIVE,
    },
    create: {
      Id: BigInt(generateId()),
      UserId: BigInt(userId),
      SettingKey: method,
      SettingValue: value,
      DataType: DEFAULTS.DATA_TYPE_STRING,
      CreatedOn: new Date(),
      CreatedBy: userId,
      Status: TWO_FACTOR_STATUS.ACTIVE,
    },
  });
};

/**
 * Deactivate 2FA setting
 */
export const deactivate2FASetting = async (
  userId: string,
  settingKey: string
) => {
  return await prisma.user_setting.update({
    where: {
      UserId_SettingKey: {
        UserId: BigInt(userId),
        SettingKey: settingKey,
      },
    },
    data: { Status: TWO_FACTOR_STATUS.INACTIVE, ModifiedOn: new Date() },
  });
};

/**
 * Get 2FA settings for user
 */
export const get2FASettingsForUser = async (userId: string) => {
  return await prisma.$queryRaw<{ SettingKey: string }[]>`
    SELECT s."SettingKey"
    FROM identity.users u
    INNER JOIN identity.user_setting s ON u."Id" = s."UserId"
    INNER JOIN identity.codes c ON c."Code" = s."SettingKey"
    INNER JOIN identity.code_type t ON t."Id" = c."CodeTypeId"
    WHERE t."Name" = '2FA'
    AND u."Id" = ${BigInt(userId)}
    AND s."Status" = 'ACT'
    ORDER BY c."Sequence";
  `;
};

/**
 * Deactivate multiple 2FA settings
 */
export const deactivateMultiple2FASettings = async (
  userId: string,
  settingKeys: string[]
) => {
  return await prisma.user_setting.updateMany({
    where: {
      UserId: BigInt(userId),
      SettingKey: {
        in: settingKeys,
      },
    },
    data: {
      Status: TWO_FACTOR_STATUS.INACTIVE,
    },
  });
};

/**
 * Upsert authenticator with full data
 */
export const upsertAuthenticatorFull = async (
  userId: string,
  secret: string
) => {
  return await prisma.user_authenticator.upsert({
    where: {
      UserId_AuthenticatorType: {
        UserId: BigInt(userId),
        AuthenticatorType: AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP,
      },
    },
    update: {
      Status: TWO_FACTOR_STATUS.ACTIVE,
    },
    create: {
      Id: BigInt(generateId()),
      UserId: BigInt(userId),
      AuthenticatorType: AUTHENTICATOR_PROVIDERS.AUTHENTICATOR_APP,
      SecretKey: secret,
      PairKey: "",
      Status: TWO_FACTOR_STATUS.ACTIVE,
      CreatedOn: new Date(),
      CreatedBy: userId,
    },
  });
};
