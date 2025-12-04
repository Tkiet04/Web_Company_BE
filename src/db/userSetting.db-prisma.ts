import prisma from "../config/prisma.config";
import { generateId } from "../utils/id.generator";
import { DATA_TYPE, STATUS } from "../constant";

export type UserSetting = {
  id: string;
  userId: string;
  settingKey: string | null;
  settingValue: string | null;
  dataType: string | null;
  createdOn?: Date | null;
  createdBy?: string | null;
  modifiedOn?: Date | null;
  modifiedBy?: string | null;
  status?: string | null;
};

/**
 * Tìm một setting theo userId và settingKey
 */
export const findUserSetting = async (userId: string, settingKey: string): Promise<UserSetting | null> => {
  const setting = await prisma.user_setting.findFirst({
    where: {
      UserId: BigInt(userId),
      SettingKey: settingKey,
    },
  });

  if (!setting) return null;

  return {
    id: setting.Id.toString(),
    userId: setting.UserId.toString(),
    settingKey: setting.SettingKey,
    settingValue: setting.SettingValue,
    dataType: setting.DataType,
    createdOn: setting.CreatedOn,
    createdBy: setting.CreatedBy,
    modifiedOn: setting.ModifiedOn,
    modifiedBy: setting.ModifiedBy,
    status: setting.Status
  };
};

/**
 * Cập nhật user setting (nếu tồn tại)
 */
export const updateUserSetting = async (id: string, value: string): Promise<UserSetting> => {
  const setting = await prisma.user_setting.update({
    where: {
      Id: BigInt(id),
    },
    data: {
      SettingValue: value,
      DataType: DATA_TYPE.STRING,
      ModifiedOn: new Date(),
      ModifiedBy: "system",
    },
  });

  return {
    id: setting.Id.toString(),
    userId: setting.UserId.toString(),
    settingKey: setting.SettingKey,
    settingValue: setting.SettingValue,
    dataType: setting.DataType,
    createdOn: setting.CreatedOn,
    createdBy: setting.CreatedBy,
    modifiedOn: setting.ModifiedOn,
    modifiedBy: setting.ModifiedBy,
    status: setting.Status
  };
};

/**
 * Tạo mới user setting
 */
export const createUserSetting = async (userId: string, settingKey: string, value: string): Promise<UserSetting> => {
  const setting = await prisma.user_setting.create({
    data: {
      Id: BigInt(generateId()),
      UserId: BigInt(BigInt(userId)),
      SettingKey: settingKey,
      SettingValue: value,
      DataType: DATA_TYPE.STRING,
      CreatedOn: new Date(),
      CreatedBy: "system",
      Status: STATUS.ACTIVE
    },
  });

  return {
    id: setting.Id.toString(),
    userId: setting.UserId.toString(),
    settingKey: setting.SettingKey,
    settingValue: setting.SettingValue,
    dataType: setting.DataType,
    createdOn: setting.CreatedOn,
    createdBy: setting.CreatedBy,
    modifiedOn: setting.ModifiedOn,
    modifiedBy: setting.ModifiedBy,
    status: setting.Status
  };
};
