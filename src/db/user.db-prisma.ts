import prisma from "../config/prisma.config";
import { convertBigIntToString } from "../utils/bigint";
import { User, UserWithRolesResponse } from "../types/response/user";
import { BaseListRequest } from "../types/request/base";
import { Prisma, users } from "@prisma/client";
import { UserCreateData } from "../types/request/user";
import {
  transformUserResponse,
  transformUserWithRolesResponse,
} from "../extensions/user/transform";
import { UpdateUserData } from "../types/express/user";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";
import { generateId } from "../utils/id.generator";
import { COLUMN_DB_MAP } from "../utils/excel/excelMapper";
import { AppError } from "../utils/AppError";
import { DuplicateCheckResult } from "../types/request/userExcel";

export const findAllUser = async (
  req: BaseListRequest
): Promise<{
  data: User[];
  pageNum: number;
  pageSize: number;
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirectionDesc,
    status,
  } = req;

  let statusList: string[] | undefined = undefined;
  if (status) {
    statusList = status.split(",").map((s) => s.trim());
  }

  const safeSortByKey = sortBy && sortBy.trim() ? sortBy : "createdOn";
  const safeSortDirection =
    sortDirection && sortDirection.trim() ? sortDirection : DEFAULT_PAGINATION.sortDirectionDesc;
  const safeSortBy =
    COLUMN_DB_MAP[safeSortByKey] || safeSortByKey || DEFAULT_PAGINATION.sortBy;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`u."Status" != 'DEL'`];

  if (statusList) {
    const statuses = statusList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`u."Status" IN (${statuses})`);
  } else if (typeof status === "string" && status.trim()) {
    whereConditions.push(`u."Status" = '${status.trim()}'`);
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(u."UserName")    LIKE LOWER('${term}') OR
      LOWER(u."Email")       LIKE LOWER('${term}') OR
      LOWER(u."DisplayName") LIKE LOWER('${term}') OR
      LOWER(u."Phone")       LIKE LOWER('${term}')
    )`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const usersRaw = await prisma.$queryRaw<
    {
      Id: bigint;
      UserName: string;
      Email: string;
      DisplayName: string | null;
      Phone: string | null;
      IsEmailConfirmed: boolean | null;
      IsPhoneConfirmed: boolean | null;
      Status: string;
      MustChangePassword: boolean | null;
      CreatedOn: Date;
      CreatedBy: string | null;
      ModifiedOn: Date | null;
      ModifiedBy: string | null;
      RoleName: string | null;
    }[]
  >(Prisma.sql`
    SELECT 
      u."Id", u."UserName", u."Email", u."DisplayName", u."Phone",
      u."IsEmailConfirmed", u."IsPhoneConfirmed", u."Status",
      u."MustChangePassword", u."CreatedOn", u."CreatedBy",
      u."ModifiedOn", u."ModifiedBy",
      r."Name" AS "RoleName"
    FROM "identity"."users" u
    LEFT JOIN "identity"."user_role" ur ON ur."UserId" = u."Id" AND ur."Status" = '${STATUS.ACTIVE}'
    LEFT JOIN "identity"."roles" r ON r."Id" = ur."RoleId" AND r."Status" = '${STATUS.ACTIVE}'
    ${Prisma.raw(whereClause)}
    ORDER BY u."${Prisma.raw(safeSortBy)}" ${Prisma.raw(safeSortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "identity"."users" u
    LEFT JOIN "identity"."user_role" ur ON ur."UserId" = u."Id" AND ur."Status" = '${STATUS.ACTIVE}'
    LEFT JOIN "identity"."roles" r ON r."Id" = ur."RoleId" AND r."Status" = '${STATUS.ACTIVE}'
    ${whereClause}
  `);

  const total = totalRaw?.[0]?.count || 0;

  const data: User[] = usersRaw.map(transformUserResponse);

  return {
    data,
    pageNum,
    pageSize,
    total,
  };
};

export const findUserByField = async (
  field: "UserName" | "Phone",
  value: string
): Promise<User | null> => {
  const where: any = {};
  where[field] = value;
  where.Status = { not: STATUS.DELETED };

  const user = await prisma.users.findFirst({
    where,
    select: {
      Id: true,
      UserName: true,
      Email: true,
      DisplayName: true,
      Phone: true,
      IsEmailConfirmed: true,
      IsPhoneConfirmed: true,
      Status: true,
      MustChangePassword: true,
      CreatedOn: true,
      CreatedBy: true,
      ModifiedOn: true,
      ModifiedBy: true,
    },
  });

  if (!user) return null;
  return transformUserResponse(user);
};

export const findByUserName = (userName: string) =>
  findUserByField("UserName", userName.toLowerCase());
export const findByPhone = (phone: string) => findUserByField("Phone", phone);

export const findById = async (id: string): Promise<User | null> => {
  const user = await prisma.users.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
    select: {
      Id: true,
      UserName: true,
      Email: true,
      DisplayName: true,
      Phone: true,
      IsEmailConfirmed: true,
      IsPhoneConfirmed: true,
      Status: true,
      MustChangePassword: true,
      CreatedOn: true,
      CreatedBy: true,
      ModifiedOn: true,
      ModifiedBy: true,
    },
  });

  if (!user) return null;

  return transformUserResponse(user);
};
export const findUserById = async (id: string): Promise<any | null> => {
  const user = await prisma.users.findFirst({
    where: {
      AND: [{ Id: BigInt(id) }, { Status: { not: STATUS.DELETED } }],
    },
  });
  return user ? convertBigIntToString(user) : null;
};

export const findByIdWithRoles = async (
  id: string
): Promise<UserWithRolesResponse | null> => {
  // Use Promise.all for parallel queries to improve performance
  const [user, userRoles] = await Promise.all([
    prisma.users.findUnique({
      where: { Id: BigInt(id) },
      select: {
        Id: true,
        UserName: true,
        Email: true,
        Phone: true,
        IsEmailConfirmed: true,
        IsPhoneConfirmed: true,
        Status: true,
        MustChangePassword: true,
        CreatedOn: true,
        CreatedBy: true,
        ModifiedOn: true,
        ModifiedBy: true,
      },
    }),
    prisma.user_role.findMany({
      where: { UserId: BigInt(id), Status: STATUS.ACTIVE },
      select: { RoleId: true },
    }),
  ]);

  if (!user) {
    return null;
  }

  // Get roles in parallel if user roles exist
  let roles: any[] = [];
  if (userRoles.length > 0) {
    const roleIds = userRoles.map((role) => role.RoleId);
    roles = await prisma.roles.findMany({
      where: { Id: { in: roleIds } },
      select: { Id: true, Name: true, Description: true },
    });
  }

  const userWithRoles: UserWithRolesResponse = transformUserWithRolesResponse(
    user,
    roles
  );

  return userWithRoles;
};

export const findByEmail = async (email: string): Promise<any | null> => {
  const user = await prisma.users.findFirst({
    where: {
      Email: {
        equals: email,
        mode: QUERY_CONSTANTS.insensitive,
      },
    },
  });
  return user ? convertBigIntToString(user) : null;
};

export const findByPhoneIncludeDEL = async (
  phone: string
): Promise<any | null> => {
  const user = await prisma.users.findFirst({ where: { Phone: phone } });
  return user ? convertBigIntToString(user) : null;
};
export const findByUserNameIncludeDEL = async (
  userName: string
): Promise<any | null> => {
  const user = await prisma.users.findFirst({
    where: {
      UserName: {
        equals: userName,
        mode: QUERY_CONSTANTS.insensitive,
      },
    },
  });
  return user ? convertBigIntToString(user) : null;
};

export const createWithActivation = async (
  userData: UserCreateData
): Promise<any> => {
  return await prisma.$transaction(async (prisma) => {
    const user = await prisma.users.create({
      data: {
        Id: BigInt(userData.id),
        UserName: userData.userName,
        DisplayName: userData.displayName,
        Email: userData.email,
        Phone: userData.phone || "",
        MustChangePassword: true,
        Status: STATUS.PENDING,
        IsEmailConfirmed: false,
        CreatedBy: userData.createdBy,
      },
    });

    const defaultRole = await prisma.roles.findFirst({
      where: {
        Name: "Default",
        Status: STATUS.ACTIVE,
      },
    });

    if (!defaultRole) {
      throw new Error("Không tìm thấy role mặc định");
    }

    await assignRoleToUser(user.Id, defaultRole.Id, userData.createdBy);

    return convertBigIntToString(user);
  });
};
const checkDuplicateFields = async (
  id: string,
  data: UpdateUserData
): Promise<void> => {
  const checks = [];
  const conditions = [];

  if (data.userName) {
    checks.push({ UserName: data.userName });
    conditions.push({
      UserName: data.userName,
      Id: { not: BigInt(id) },
    });
  }

  if (data.email) {
    checks.push({ Email: data.email });
    conditions.push({
      Email: data.email,
      Id: { not: BigInt(id) },
      Status: { not: STATUS.DELETED },
    });
  }

  if (data.phone) {
    checks.push({ Phone: data.phone });
    conditions.push({
      Phone: data.phone,
      Id: { not: BigInt(id) },
      Status: { not: STATUS.DELETED },
    });
  }

  if (conditions.length === 0) return;

  const [allUsers, activeUsers] = await Promise.all([
    data.userName
      ? prisma.users.findMany({
          where: {
            Id: { not: BigInt(id) },
            UserName: data.userName,
          },
          select: {
            UserName: true,
            Status: true,
          },
        })
      : [],

    prisma.users.findMany({
      where: {
        OR: conditions.filter((c) => !("UserName" in c)),
      },
      orderBy: {
        CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc,
      },
      select: {
        Email: true,
        Phone: true,
        Status: true,
      },
    }),
  ]);

  const duplicatedFields: string[] = [];

  if (data.userName && allUsers.some((u) => u.UserName === data.userName)) {
    duplicatedFields.push("userName");
  }

  const checkActive = (field: "Email" | "Phone", value: string) => {
    return activeUsers.some((u) => u[field] === value);
  };

  if (data.email && checkActive("Email", data.email)) {
    duplicatedFields.push("email");
  }

  if (data.phone && checkActive("Phone", data.phone)) {
    duplicatedFields.push("phone");
  }

  if (duplicatedFields.length > 0) {
    const fieldLabels: Record<string, string> = {
      userName: "Tên đăng nhập",
      email: "Email",
      phone: "Số điện thoại",
    };

    const conflictMessages = duplicatedFields.map((field) => {
      const value = data[field as keyof typeof data] ?? "";
      return `${fieldLabels[field]} '${value}' đã tồn tại`;
    });

    const errorMessage = conflictMessages.join(", ") + ".";

    throw AppError.conflict(errorMessage, "DUPLICATE_FIELD", {
      errors: { target: duplicatedFields },
    });
  }
};
export const restoreUser = async (
  id: string,
  data: UpdateUserData
): Promise<users | null> => {
  const existing = await prisma.users.findUnique({
    where: { Id: BigInt(id) },
  });

  if (!existing || existing.Status !== STATUS.DELETED) {
    return null;
  }

  const result = await prisma.users.update({
    where: { Id: BigInt(id) },
    data: {
      Status: data.status,
      UserName: data.userName,
      DisplayName: data.displayName,
      Phone: data.phone,
      Email: data.email,
      CreatedBy: data.modifiedBy,
      CreatedOn: new Date(),
    },
  });

  return result;
};

export const unlockUser = async (
  id: string,
  userName: string
): Promise<User> => {
  const update = await prisma.users.update({
    where: {
      Id: BigInt(id),
      Status: { not: STATUS.DELETED },
    },
    data: {
      FailedLoginAttempts: 0,
      Status: STATUS.ACTIVE,
      ModifiedBy: userName,
      ModifiedOn: new Date(),
    },
  });
  return {
    id: update.Id.toString(),
    userName: update.UserName,
    email: update.Email,
    displayName: update.DisplayName!,
    phone: update.Phone,
    isEmailConfirmed: update.IsEmailConfirmed!,
    isPhoneConfirmed: update.IsPhoneConfirmed!,
    roleName: null,
    status: update.Status,
    mustChangePassword: update.MustChangePassword!,
    createdOn: update.CreatedOn,
    createdBy: update.CreatedBy!,
    modifiedOn: update.ModifiedOn!,
    modifiedBy: update.ModifiedBy!,
  };
};

export const updateUser = async (
  id: string,
  data: UpdateUserData
): Promise<User | null> => {
  await checkDuplicateFields(id, data);
  const existing = await prisma.users.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });

  if (!existing) return null;

  const result = await prisma.users.update({
    where: { Id: BigInt(id) },
    data: {
      DisplayName: data.displayName,
      UserName: data.userName,
      Phone: data.phone,
      Email: data.email,
      ModifiedOn: new Date(),
      ModifiedBy: data.modifiedBy,
    },
  });
  return {
    id: result.Id.toString(),
    userName: result.UserName,
    email: result.Email,
    displayName: result.DisplayName || "",
    phone: result.Phone || "",
    isEmailConfirmed: result.IsEmailConfirmed || false,
    isPhoneConfirmed: result.IsPhoneConfirmed || false,
    roleName: null,
    status: result.Status,
    mustChangePassword: result.MustChangePassword || false,
    createdOn: result.CreatedOn,
    createdBy: result.CreatedBy || undefined,
    modifiedOn: result.ModifiedOn || undefined,
  };
};

export const updatePasswordFirstTime = async (
  userId: string,
  hashedPassword: string
): Promise<boolean> => {
  await prisma.users.update({
    where: { Id: BigInt(userId) },
    data: {
      PasswordHash: hashedPassword,
      MustChangePassword: false,
      ModifiedOn: new Date(),
    },
  });

  return true;
};

export const remove = async (
  id: string,
  modifiedBy: string
): Promise<boolean> => {
  const user = await prisma.users.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });

  if (!user) return false;

  await prisma.users.update({
    where: { Id: BigInt(id) },
    data: {
      Status: STATUS.DELETED,
      ModifiedOn: new Date(),
      ModifiedBy: modifiedBy,
    },
  });
  return true;
};

export const findRoleByName = async (name: string) => {
  return prisma.roles.findFirst({
    where: {
      Name: name,
      Status: STATUS.ACTIVE,
    },
  });
};

export const assignRoleToUser = async (
  userId: bigint | string,
  roleId: bigint | string,
  createdBy?: string | null
) => {
  try {
    const existingUserRole = await prisma.user_role.findFirst({
      where: {
        UserId: BigInt(userId),
        RoleId: BigInt(roleId),
      },
    });

    if (existingUserRole) {
      return existingUserRole;
    }

    return await prisma.user_role.create({
      data: {
        Id: BigInt(generateId()),
        UserId: BigInt(userId),
        RoleId: BigInt(roleId),
        CreatedBy: createdBy ?? undefined,
      },
    });
  } catch (error) {
    return null;
  }
};

export const checkDuplicateUserForImport = async (userData: {
  userName: string;
  email: string;
  phone?: string;
}): Promise<DuplicateCheckResult> => {
  try {
    const activeUserByUsername = await prisma.users.findFirst({
      where: {
        UserName: { equals: userData.userName, mode: QUERY_CONSTANTS.insensitive },
        Status: { not: STATUS.DELETED },
      },
    });

    const activeUserByEmail = await prisma.users.findFirst({
      where: {
        Email: { equals: userData.email, mode: QUERY_CONSTANTS.insensitive },
        Status: { not: STATUS.DELETED },
      },
    });

    const activeUserByPhone = await prisma.users.findFirst({
      where: { Phone: userData.phone, Status: { not: STATUS.DELETED } },
    });

    const usernameExists = !!activeUserByUsername;
    const emailExists = !!activeUserByEmail;
    const phoneExists = !!activeUserByPhone;

    if (usernameExists || emailExists || phoneExists) {
      return { usernameExists, emailExists, phoneExists };
    }

    const deletedUserByUsername = await prisma.users.findFirst({
      where: {
        UserName: { equals: userData.userName, mode: QUERY_CONSTANTS.insensitive },
        Status: STATUS.DELETED,
      },
    });
    if (deletedUserByUsername) {
      return { usernameExists: true, emailExists: false, phoneExists: false };
    }

    const deletedUserToRestore = await prisma.users.findFirst({
      where: {
        OR: [
          { Email: userData.email },
          ...(userData.phone ? [{ Phone: userData.phone }] : []),
        ],
        Status: STATUS.DELETED,
      },
    });
    if (deletedUserToRestore) {
      return {
        usernameExists: false,
        emailExists: false,
        phoneExists: false,
        can_restore: true,
        user_id: deletedUserToRestore.Id.toString(),
      };
    }

    return {
      usernameExists: false,
      emailExists: false,
      phoneExists: false,
      can_create: true,
    };
  } catch (error) {
    return { usernameExists: false, emailExists: false, phoneExists: false };
  }
};
export const updateFailedLoginAttempts = async (
  userId: bigint
): Promise<number> => {
  const updated = await prisma.users.update({
    where: { Id: userId },
    data: {
      FailedLoginAttempts: {
        increment: 1,
      },
    },
    select: {
      FailedLoginAttempts: true,
    },
  });
  const failedAttempts = updated.FailedLoginAttempts ?? 0;

  if (failedAttempts >= 5) {
    await prisma.users.update({
      where: { Id: userId },
      data: {
        Status: STATUS.BANNED,
      },
    });
  }

  return failedAttempts;
};
export const resetFailedLoginAttempts = async (userId: bigint) => {
  await prisma.users.update({
    where: {
      Id: userId,
    },
    data: {
      FailedLoginAttempts: 0,
    },
  });
};

export const isLoginFailed5Times = async (userId: bigint): Promise<boolean> => {
  const user = await prisma.users.findUnique({
    where: {
      Id: userId,
    },
    select: {
      FailedLoginAttempts: true,
    },
  });
  if (!user) {
    return false;
  }
  return (user.FailedLoginAttempts ?? 0) >= 5;
};
