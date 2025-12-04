import { users } from "@prisma/client";
import bcrypt from "bcryptjs";

import { userDb, auditDb, userRoleDb } from "../db";
import { AppError } from "../utils/AppError";
import { generateId } from "../utils/id.generator";
import sendMail from "../utils/sendMail";
import { generateActivationToken } from "../utils/jwt";
import config from "../config";
import {
  CreateUserResponse,
  DeleteUserResponse,
  GetAllUsersResponse,
  GetUserByIdResponse,
  GetUserWithRoleResponse,
  UnlockUserResponse,
  UpdateUserResponse,
  User,
} from "../types/response/user";
import {
  GetRoleResponse,
  RemoveRoleResponse,
  Role,
  AssignRoleResponse,
  UserRoleResponse,
} from "../types/response";
import {
  CreateUserRequest,
  UpdatePasswordRequest,
  UpdateUserRequest,
} from "../types/request/user";
import {
  AuthenticatedRequest,
  AuthOnlyRequest,
  AuthWithBody,
  AuthWithParams,
  BaseListRequest,
  BodyRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request/base";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";
import prisma from "../config/prisma.config";
import { STATUS } from "../constant";
import { normalizePhone } from "../utils/phoneNormalization";
import { transformUserResponse } from "../extensions/user/transform";
async function ensureFieldIsUnique(
  fieldValue: string,
  fieldLabel: string,
  finder: () => Promise<any>
): Promise<any | null> {
  const existing = await finder();
  if (existing && existing.Status !== STATUS.DELETED) {
    throw new AppError(`${fieldLabel} đã có người sử dụng`, 409);
  }

  return existing;
}

export const createUser = async (
  req: AuthWithBody<CreateUserRequest>
): Promise<CreateUserResponse> => {
  const { userName, email, phone = "", displayName } = req.body;
  const normalizedUserName = userName.toLowerCase();
  const createdBy = req.user.name;
  const id = generateId();
  const normalized = normalizePhone(phone);

  const userNameUser = await ensureFieldIsUnique(
    normalizedUserName,
    "Tên đăng nhập",
    () => userDb.findByUserNameIncludeDEL(normalizedUserName)
  );

  if (userNameUser) {
    throw new AppError("Tên đăng nhập này đã được sử dụng!", 400);
  }
  const emailUser = await ensureFieldIsUnique(email, "Email", () =>
    userDb.findByEmail(email)
  );
  const phoneUser = await ensureFieldIsUnique(phone, "Số điện thoại", () =>
    userDb.findByPhoneIncludeDEL(phone)
  );

  const deletedUser = emailUser || phoneUser;
  if (deletedUser) {
    const updatedUser = await userDb.restoreUser(deletedUser.Id.toString(), {
      displayName,
      userName: normalizedUserName,
      email,
      phone: normalized!,
      status: STATUS.PENDING,
      modifiedBy: createdBy,
    });
    await updateRoleDefault(updatedUser?.Id!, createdBy);
    await sendActivationEmailAsync(updatedUser!);
    const result = transformUserResponse(updatedUser!);
    return ResponseHelper.success(
      result,
      "Tạo người dùng thành công",
      "USER_CREATED",
      200
    );
  }

  const user = await userDb.createWithActivation({
    id,
    userName: normalizedUserName,
    displayName,
    email,
    phone: normalized,
    createdBy,
  });

  await sendActivationEmailAsync(user);

  return ResponseHelper.success(
    user,
    "Tạo người dùng thành công",
    "USER_CREATED",
    201
  );
};

export const updateRoleDefault = async (userId: bigint, createdBy: string) => {
  const roleDefault = await userRoleDb.getRoleByName("Default");
  if (!roleDefault) {
    throw AppError.notFound(
      "Không tìm thấy quyền mặc định để gán cho người dùng này"
    );
  }
  await userRoleDb.updateFirstRoleForUser(userId, roleDefault?.Id, createdBy);
};
export const updateUser = async (
  req: AuthenticatedRequest<{ id: string }, UpdateUserRequest>
): Promise<UpdateUserResponse> => {
  const { id } = req.params;
  const updateData = { ...req.body };
  if (updateData.userName) {
    updateData.userName = updateData.userName.toLowerCase();
  }
  const phoneNormalization = normalizePhone(updateData.phone);
  if (phoneNormalization === undefined) {
    throw AppError.forbidden("Số điện thoại không hợp lệ");
  }
  const result = await userDb.updateUser(id, {
    ...updateData,
    modifiedBy: req.user.name,
  });

  if (!result) {
    throw AppError.notFound("Role not found");
  }

  return ResponseHelper.success(
    result,
    "User updated successfully",
    "USER_UPDATED",
    200
  );
};

export const sendActivationEmailAsync = async (user: users): Promise<void> => {
  const token = generateActivationToken(user);
  const link = `${config.swagger.frontendUrl}/auth/activate?token=${token}`;
  sendMail({
    email: user.Email,
    subject: "Kích hoạt tài khoản Phuhoa Fresh",
    template: "activation-mail",
    data: { user: { name: user.UserName }, activationLink: link },
  }).catch;
};

export const confirmEmail = async (userId: string): Promise<void> => {
  const user = await userDb.findUserById(userId);
  if (!user) throw AppError.notFound("Không tìm thấy người dùng");

  if (user.Status === STATUS.ACTIVATING) {
    throw AppError.conflict(
      "Tài khoản đã được xác nhận trước đó, bạn cần đặt mật khẩu để kích hoạt",
      "ACCOUNT_CONFIRMED_NOT_ACTIVATED"
    );
  }

  if (user.IsEmailConfirmed && user.Status === STATUS.ACTIVE) {
    throw AppError.conflict(
      "Tài khoản đã được kích hoạt, vui lòng đăng nhập để sử dụng",
      "ACCOUNT_ACTIVATED"
    );
  }

  await prisma.users.update({
    where: { Id: BigInt(userId) },
    data: {
      IsEmailConfirmed: true,
      Status: STATUS.ACTIVATING,
      ModifiedOn: new Date(),
    },
  });
};

export const getAllUsers = async (
  req: QueryRequest<BaseListRequest>
): Promise<GetAllUsersResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { data, total } = await userDb.findAllUser({
    ...filters,
    ...pagination,
  });
  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Users retrieved successfully"
  );
};

export const getUserById = async (
  req: ParamsRequest<{ id: string }>
): Promise<GetUserByIdResponse> => {
  const { id } = req.params;

  const result = await userDb.findById(id);
  if (!result) {
    throw AppError.notFound("User not found");
  }
  return ResponseHelper.success(result, "User retrieved successfully");
};

export const getUserByIdWithRoles = async (
  req: AuthOnlyRequest
): Promise<GetUserWithRoleResponse> => {
  const { id } = req.user;

  const result = await userDb.findByIdWithRoles(id);
  if (!result) {
    throw AppError.notFound("User not found");
  }
  return ResponseHelper.success(result, "User retrieved successfully");
};

export const updatePassword = async (
  req: AuthWithBody<UpdatePasswordRequest>
): Promise<void> => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;
  if (!userId)
    throw new AppError("Không tìm thấy người dùng trong yêu cầu", 401);

  const user = await userDb.findUserById(userId);
  if (!user) throw new AppError("Không tìm thấy người dùng.", 404);

  const isMatch = await bcrypt.compare(currentPassword, user.PasswordHash);
  if (!isMatch) throw new AppError("Mật khẩu hiện tại không chính xác", 400);

  if (currentPassword === newPassword)
    throw new AppError(
      "Mật khẩu mới không được trùng với mật khẩu hiện tại.",
      400
    );

  const isPasswordReusedIn6Month = await auditDb.isPasswordReusedIn6Months(
    userId,
    newPassword
  );
  if (isPasswordReusedIn6Month)
    throw new AppError(
      "Mật khẩu này đã được sử dụng trong 6 tháng gần đây. Vui lòng chọn mật khẩu khác.",
      400
    );

  const newHash = await bcrypt.hash(newPassword, 10);
  const success = await userDb.updatePasswordFirstTime(userId, newHash);
  if (!success) throw new AppError("Thay đổi mật khẩu thất bại.", 500);
};

export const resetUserPassword = async (userId: string) => {
  const user = await userDb.findById(userId);
  if (!user) throw new AppError("User not found", 404);
  if (user.status !== STATUS.ACTIVE)
    throw new AppError("User status must be Active", 400);

  const newPassword = generateStrongPassword();
  const hash = await bcrypt.hash(newPassword, 10);
  await userDb.updatePasswordFirstTime(userId, hash);
  await sendMail({
    email: user.email,
    subject: "Đặt lại mật khẩu Phuhoa Fresh",
    template: "reset-password",
    data: { name: user.userName, password: newPassword },
  });
  return ResponseHelper.success(
    null,
    "Mật khẩu đã được đặt lại và gửi về email người dùng"
  );
};

export const deleteUser = async (
  req: AuthWithParams<{ id: string }>
): Promise<DeleteUserResponse> => {
  const { id } = req.params;

  const result = await userDb.remove(id, req.user.name);
  if (!result) {
    throw AppError.notFound("User not found");
  }

  return ResponseHelper.success(null, "User deleted successfully");
};

export const unlockUser = async (
  req: BodyRequest<{ id: string }>
): Promise<UnlockUserResponse> => {
  const { id } = req.body;
  const existingUser = await userDb.findById(id);
  if (!existingUser) {
    throw AppError.notFound("Không tìm thấy người dùng!");
  }
  const updateUser = await userDb.unlockUser(id, req.user!.name);
  return ResponseHelper.success(updateUser, "Mở khóa thành công!");
};

export const resendActivationEmail = async (email: string): Promise<void> => {
  const user = await userDb.findByEmail(email);
  if (!user) {
    throw AppError.notFound("Không tìm thấy người dùng!");
  }
  if (user.IsEmailConfirmed && user.Status === STATUS.ACTIVATING) {
    throw AppError.conflict(
      "Tài khoản đã được xác nhận trước đó, bạn cần đặt mật khẩu để kích hoạt",
      "ACCOUNT_ACTIVATING"
    );
  }
  await sendActivationEmailAsync(user);
};

const generateStrongPassword = (): string => {
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const numbers = "0123456789";
  const special = "!@#$%^&*()_+-=<>?";

  let password = "";
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];

  const allChars = lowercase + uppercase + numbers + special;
  for (let i = 0; i < 4; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  return password
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
};

export const assignRole = async (
  req: AuthWithParams<{ userId: string }>
): Promise<AssignRoleResponse> => {
  const { userId } = req.params;
  const { roleId, expiresAt } = req.body;
  const createdBy = req.user.name;

  if (userId === req.user.id) {
    throw AppError.conflict(
      "Không thể gán vai trò cho chính mình",
      "SELF_ASSIGNMENT_NOT_ALLOWED"
    );
  }

  return await prisma.$transaction(async (tx) => {
    const currentActiveRole = await tx.user_role.findFirst({
      where: {
        UserId: BigInt(userId),
        Status: STATUS.ACTIVE,
      },
    });

    // Check if the user already has this role with the same expiration
    if (currentActiveRole) {
      const isSameRole = currentActiveRole.RoleId.toString() === roleId;

      const currentExpires = currentActiveRole.ExpiresAt
        ? new Date(currentActiveRole.ExpiresAt).getTime()
        : null;
      const incomingExpires = expiresAt ? new Date(expiresAt).getTime() : null;

      const isSameExpiration = currentExpires === incomingExpires;

      if (isSameRole && isSameExpiration) {
        const result: UserRoleResponse = {
          id: currentActiveRole.Id.toString(),
          userId: currentActiveRole.UserId.toString(),
          roleId: currentActiveRole.RoleId.toString(),
          createdOn: currentActiveRole.CreatedOn,
          createdBy: currentActiveRole.CreatedBy || "",
          modifiedOn: currentActiveRole.ModifiedOn || null,
          modifiedBy: currentActiveRole.ModifiedBy || "",
          expiresAt: currentActiveRole.ExpiresAt,
          status: currentActiveRole.Status || "",
        };
        return ResponseHelper.success(result, "Gán vai trò thành công");
      }
    }

    const role = await tx.roles.findUnique({
      where: { Id: BigInt(roleId) },
    });
    if (!role) {
      throw AppError.notFound("Không tìm thấy vai trò", "ROLE_NOT_FOUND", {
        roleId,
      });
    }

    await tx.user_role.updateMany({
      where: {
        UserId: BigInt(userId),
        Status: STATUS.ACTIVE,
      },
      data: {
        Status: STATUS.INACTIVE,
        ExpiresAt: null,
      },
    });

    let assignedRole = await tx.user_role.findFirst({
      where: {
        UserId: BigInt(userId),
        RoleId: BigInt(roleId),
      },
    });

    if (assignedRole) {
      assignedRole = await tx.user_role.update({
        where: { Id: assignedRole.Id },
        data: {
          Status: STATUS.ACTIVE,
          ExpiresAt: expiresAt,
          ModifiedBy: createdBy,
          ModifiedOn: new Date(),
        },
      });
    } else {
      assignedRole = await tx.user_role.create({
        data: {
          Id: BigInt(generateId()),
          UserId: BigInt(userId),
          RoleId: BigInt(roleId),
          ExpiresAt: expiresAt,
          Status: STATUS.ACTIVE,
          CreatedBy: createdBy,
          CreatedOn: new Date(),
        },
      });
    }

    const result: UserRoleResponse = {
      id: assignedRole.Id.toString(),
      userId: assignedRole.UserId.toString(),
      roleId: assignedRole.RoleId.toString(),
      createdOn: assignedRole.CreatedOn,
      createdBy: assignedRole.CreatedBy || "",
      modifiedOn: assignedRole.ModifiedOn || null,
      modifiedBy: assignedRole.ModifiedBy || "",
      expiresAt: assignedRole.ExpiresAt,
      status: assignedRole.Status || "",
    };

    return ResponseHelper.success(result, "Gán vai trò thành công");
  });
};

export const getRole = async (
  req: ParamsRequest<{ userId: string }>
): Promise<GetRoleResponse> => {
  const userId = req.params.userId;

  const userRole = await prisma.user_role.findFirst({
    where: {
      UserId: BigInt(userId),
      Status: STATUS.ACTIVE,
    },
  });

  if (!userRole) {
    return ResponseHelper.success(null, "Người dùng chưa có vai trò nào");
  }

  const role = await prisma.roles.findUnique({
    where: {
      Id: userRole.RoleId,
    },
  });

  if (!role) {
    throw AppError.notFound("Không tìm thấy vai trò", "ROLE_NOT_FOUND", {
      roleId: userRole.RoleId.toString(),
    });
  }

  return ResponseHelper.success<Role>(
    {
      id: role.Id.toString(),
      name: role.Name,
      description: role.Description,
      isSystemRole: role.IsSystemRole ?? false,
      expiresAt: userRole.ExpiresAt,
      status: role.Status,
      createdOn: role.CreatedOn,
      createdBy: role.CreatedBy ?? "system",
      modifiedOn: role.ModifiedOn ?? null,
      modifiedBy: role.ModifiedBy ?? null,
    },
    "Lấy quyền của người dùng thành công"
  );
};

export const removeRole = async (
  req: AuthWithParams<{ userId: string }>
): Promise<RemoveRoleResponse> => {
  const userId = req.params.userId;

  if (req.user.id === userId) {
    throw AppError.conflict(
      "Bạn không thể xóa vai trò của chính mình",
      "CANNOT_REMOVE_OWN_ROLE"
    );
  }

  await prisma.user_role.updateMany({
    where: { UserId: BigInt(userId), Status: STATUS.ACTIVE },
    data: { Status: STATUS.INACTIVE },
  });

  return ResponseHelper.success(null, "Đã xóa tất cả vai trò của người dùng");
};
