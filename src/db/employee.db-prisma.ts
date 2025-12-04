import prisma from "../config/prisma.config";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";
import { transformEmployeeResponse } from "../extensions/employee/transform";
import type { Employee, BaseEmployee } from "../types/response";
import { BaseListRequest } from "../types/request/base";
import { Prisma } from "@prisma/client";
import { CreateEmployeeRequest, UpdateEmployeeRequest } from "../types/request/employee";
import { generateId } from "../utils/id.generator";
import { AppError } from "../utils/AppError";

export function handleUniqueConstraintError(err: any): void {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    const target = (err as any)?.meta?.target as string[] | string | undefined;
    const targetStr = Array.isArray(target) ? target.join(',') : String(target || '');
    const lowerTarget = targetStr.toLowerCase();
    const lowerMsg = String(err.message || '').toLowerCase();

    if (lowerTarget.includes('userid') || lowerMsg.includes('userid')) {
      throw AppError.conflict('Tài khoản đã được liên kết với nhân viên khác');
    }
    if (lowerTarget.includes('employeecode') || lowerMsg.includes('employeecode')) {
      throw AppError.conflict('Mã nhân viên đã tồn tại');
    }
    if (lowerTarget.includes('email') || lowerMsg.includes('email')) {
      throw AppError.conflict('Email đã tồn tại');
    }
    if (lowerTarget.includes('phone') || lowerMsg.includes('phone')) {
      throw AppError.conflict('Số điện thoại đã tồn tại');
    }
    if (lowerTarget.includes('nationalid') || lowerMsg.includes('nationalid')) {
      throw AppError.conflict('CMND/CCCD đã tồn tại');
    }
    throw AppError.conflict('Trùng dữ liệu vi phạm ràng buộc duy nhất');
  }

  const raw = String(err?.message || '');
  const lowerRaw = raw.toLowerCase();
  if (
    lowerRaw.includes('23505') ||
    lowerRaw.includes('duplicate key') ||
    lowerRaw.includes('already exists') ||
    lowerRaw.includes('unique')
  ) {
    if (lowerRaw.includes('userid')) throw AppError.conflict('Tài khoản đã được liên kết với nhân viên khác');
    if (lowerRaw.includes('employeecode')) throw AppError.conflict('Mã nhân viên đã tồn tại');
    if (lowerRaw.includes('email')) throw AppError.conflict('Email đã tồn tại');
    if (lowerRaw.includes('phone')) throw AppError.conflict('Số điện thoại đã tồn tại');
    if (lowerRaw.includes('nationalid')) throw AppError.conflict('CMND/CCCD đã tồn tại');
    throw AppError.conflict('Trùng dữ liệu vi phạm ràng buộc duy nhất');
  }

  
  return;
}

export const findAllBaseEmployees = async (): Promise<BaseEmployee[]> => {
  const employees = await prisma.employees.findMany({
    where: { Status: { not: STATUS.DELETED } },
    select: {
      Id: true,
      FullName: true,
      EmployeeCode: true,
    },
    orderBy: { FullName: DEFAULT_PAGINATION.sortDirectionDesc },
  });

  return employees.map(emp => ({
    id: emp.Id.toString(),
    fullName: emp.FullName || "",
    employeeCode: emp.EmployeeCode == null ? "" : String(emp.EmployeeCode),
  }));
};

export const findAllEmployees = async (
  req: BaseListRequest
): Promise<{
  data: Employee[];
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
  
  const columnMap: { [key: string]: string } = {
    createdOn: "CreatedOn",
    modifiedOn: "ModifiedOn",
    employeeCode: "EmployeeCode",
    firstName: "FirstName",
    lastName: "LastName",
    fullName: "FullName",
    email: "Email",
    phone: "Phone"
  };
  
  const safeSortBy = columnMap[safeSortByKey] || safeSortByKey || "CreatedOn";

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`e."Status" != '${STATUS.DELETED}'`];

  if (statusList) {
    const statuses = statusList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`e."Status" IN (${statuses})`);
  } else if (typeof status === "string" && status.trim()) {
    whereConditions.push(`e."Status" = '${status.trim()}'`);
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(e."EmployeeCode") LIKE LOWER('${term}') OR
      LOWER(e."FirstName")    LIKE LOWER('${term}') OR
      LOWER(e."LastName")     LIKE LOWER('${term}') OR
      LOWER(e."FullName")     LIKE LOWER('${term}') OR
      LOWER(e."Email")        LIKE LOWER('${term}') OR
      LOWER(e."Phone")        LIKE LOWER('${term}') OR
      LOWER(e."UserName")     LIKE LOWER('${term}')
    )`);
  }

  const rawCreatedOn: any = (req as any)?.createdOn ?? (req as any)?.CreatedOn;
  if (rawCreatedOn) {
    const ts = Number(rawCreatedOn);
    if (!Number.isNaN(ts)) {
      const start = new Date(ts);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      const startIso = start.toISOString();
      const endIso = end.toISOString();
      whereConditions.push(`e."CreatedOn" >= '${startIso}' AND e."CreatedOn" < '${endIso}'`);
    }
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const employeesRaw = await prisma.$queryRaw<
    {
      Id: bigint;
      UserId: bigint | null;
      UserName: string | null;
      EmployeeCode: string;
      FirstName: string;
      LastName: string;
      FullName: string | null;
      DateOfBirth: Date | null;
      Gender: string | null;
      NationalId: string | null;
      Address: string | null;
      Phone: string | null;
      Email: string | null;
      MaritalStatus: string | null;
      Status: string;
      CreatedBy: string;
      CreatedOn: Date;
      ModifiedBy: string | null;
      ModifiedOn: Date | null;
    }[]
  >(Prisma.sql`
    SELECT 
      e."Id", e."UserId", e."UserName", e."EmployeeCode", 
      e."FirstName", e."LastName", e."FullName",
      e."DateOfBirth", e."Gender", e."NationalId", e."Address",
      e."Phone", e."Email", e."MaritalStatus", e."Status",
      e."CreatedBy", e."CreatedOn", e."ModifiedBy", e."ModifiedOn"
    FROM "personnel"."employees" e
    ${Prisma.raw(whereClause)}
    ORDER BY e."${Prisma.raw(safeSortBy)}" ${Prisma.raw(safeSortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "personnel"."employees" e
    ${whereClause}
  `);

  const total = totalRaw?.[0]?.count || 0;

  const data: Employee[] = employeesRaw.map(transformEmployeeResponse);

  return {
    data,
    pageNum,
    pageSize,
    total,
  };
};

export const searchEmployees = async (search: string): Promise<BaseEmployee[]> => {
  const employees = await prisma.employees.findMany({
    where: {
      Status: { not: STATUS.DELETED },
      OR: [
        { FullName: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
        { EmployeeCode: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
      ],
    },
    select: {
      Id: true,
      FullName: true,
      EmployeeCode: true,
    },
    orderBy: { FullName: DEFAULT_PAGINATION.sortDirectionAsc },
  });

  return employees.map(emp => ({
    id: emp.Id.toString(),
    fullName: emp.FullName || "",
    employeeCode: emp.EmployeeCode == null ? "" : String(emp.EmployeeCode),
  }));
};

export const findEmployeeById = async (id: string): Promise<Employee | null> => {
  const employeeRaw = await prisma.$queryRaw<
    {
      Id: bigint;
      UserId: bigint | null;
      UserName: string | null;
      EmployeeCode: string;
      FirstName: string;
      LastName: string;
      FullName: string | null;
      DateOfBirth: Date | null;
      Gender: string | null;
      NationalId: string | null;
      Address: string | null;
      Phone: string | null;
      Email: string | null;
      MaritalStatus: string | null;
      Status: string;
      CreatedBy: string;
      CreatedOn: Date;
      ModifiedBy: string | null;
      ModifiedOn: Date | null;
    }[]
  >(Prisma.sql`
    SELECT 
      e."Id", e."UserId", e."UserName", e."EmployeeCode", 
      e."FirstName", e."LastName", e."FullName",
      e."DateOfBirth", e."Gender", e."NationalId", e."Address",
      e."Phone", e."Email", e."MaritalStatus", e."Status",
      e."CreatedBy", e."CreatedOn", e."ModifiedBy", e."ModifiedOn"
    FROM "personnel"."employees" e
    WHERE e."Id" = ${BigInt(id)} AND e."Status" != '${STATUS.DELETED}'
  `);

  if (!employeeRaw || employeeRaw.length === 0) {
    return null;
  }

  const emp = employeeRaw[0];
  return transformEmployeeResponse(emp);
};

export const createEmployee = async (
  data: CreateEmployeeRequest,
  createdBy: string
): Promise<Employee> => {
  const newId = generateId();
  
  const employeeCode = data.employeeCode?.trim().substring(0, 20) || '';
  const firstName = data.firstName?.trim().substring(0, 100) || '';
  const lastName = data.lastName?.trim().substring(0, 100) || '';
  const userName = data.userName?.trim().substring(0, 100) || null;
  const email = data.email?.trim().substring(0, 100) || null;
  const phone = data.phone?.trim().substring(0, 20) || null;
  const nationalId = data.nationalId?.trim().substring(0, 20) || null;
  const address = data.address?.trim().substring(0, 500) || null;
  const maritalStatus = data.maritalStatus?.trim().substring(0, 5) || null;
  const gender = data.gender?.trim().substring(0, 10) || null;

  const safeUserId = (() => {
    if (data.userId === undefined || data.userId === null) return null;
    const raw = String(data.userId).trim();
    return /^\d+$/.test(raw) ? BigInt(raw) : null;
  })();
  const safeDateOfBirth = data.dateOfBirth && !isNaN(Date.parse(data.dateOfBirth))
    ? new Date(data.dateOfBirth)
    : null;
  try {
    const employeeRaw = await prisma.$queryRaw<
    {
      Id: bigint;
      UserId: bigint | null;
      UserName: string | null;
      EmployeeCode: string;
      FirstName: string;
      LastName: string;
      FullName: string | null;
      DateOfBirth: Date | null;
      Gender: string | null;
      NationalId: string | null;
      Address: string | null;
      Phone: string | null;
      Email: string | null;
      MaritalStatus: string | null;
      Status: string;
      CreatedBy: string;
      CreatedOn: Date;
      ModifiedBy: string | null;
      ModifiedOn: Date | null;
    }[]
  >(Prisma.sql`
    INSERT INTO "personnel"."employees" (
      "Id", "UserId", "UserName", "EmployeeCode", "FirstName", "LastName",
      "DateOfBirth", "Gender", "NationalId", "Address", "Phone", "Email", 
      "MaritalStatus", "Status", "CreatedBy", "CreatedOn", "ModifiedBy", "ModifiedOn"
    ) VALUES (
      ${BigInt(newId)}, 
      ${safeUserId}, 
      ${userName}, 
      ${employeeCode}, 
      ${firstName}, 
      ${lastName},
      ${safeDateOfBirth}, 
      ${gender}, 
      ${nationalId}, 
      ${address}, 
      ${phone}, 
      ${email},
      ${maritalStatus}, 
      ${STATUS.ACTIVE}, 
      ${createdBy.substring(0, 100)}, 
      ${new Date()}, 
      ${null}, 
      ${null}
    )
    RETURNING 
      "Id", "UserId", "UserName", "EmployeeCode", "FirstName", "LastName", "FullName",
      "DateOfBirth", "Gender", "NationalId", "Address", "Phone", "Email", 
      "MaritalStatus", "Status", "CreatedBy", "CreatedOn", "ModifiedBy", "ModifiedOn"
  `);
 
    if (!employeeRaw || employeeRaw.length === 0) {
      throw AppError.internal('Failed to create employee');
    }
    return transformEmployeeResponse(employeeRaw[0]);
  } catch (err: any) {
    handleUniqueConstraintError(err);
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2000') {
        throw AppError.badRequest('Một hoặc nhiều trường vượt quá độ dài cho phép');
      }
      if (err.code === 'P2025') {
        throw AppError.notFound('Không tìm thấy bản ghi liên quan');
      }
    }
    if (err instanceof TypeError || /BigInt/.test(String(err?.message))) {
      throw AppError.badRequest('Định danh số không hợp lệ');
    }
    throw AppError.internal(err?.message || 'Lỗi hệ thống khi tạo nhân viên');
  }
};

export const updateEmployee = async (
  id: string,
  data: UpdateEmployeeRequest,
  modifiedBy: string
): Promise<Employee | null> => {
  const updateData: any = {
    ModifiedBy: modifiedBy,
    ModifiedOn: new Date(),
  };

  if (data.userId !== undefined) updateData.UserId = data.userId ? BigInt(data.userId) : null;
  if (data.userName !== undefined) updateData.UserName = data.userName;
  if (data.firstName !== undefined) updateData.FirstName = data.firstName;
  if (data.lastName !== undefined) updateData.LastName = data.lastName;
  if (data.dateOfBirth !== undefined) updateData.DateOfBirth = data.dateOfBirth ? new Date(data.dateOfBirth) : null;
  if (data.gender !== undefined) updateData.Gender = data.gender;
  if (data.nationalId !== undefined) updateData.NationalId = data.nationalId;
  if (data.address !== undefined) updateData.Address = data.address;
  if (data.phone !== undefined) updateData.Phone = data.phone;
  if (data.email !== undefined) updateData.Email = data.email;
  if (data.maritalStatus !== undefined) updateData.MaritalStatus = data.maritalStatus;
  if (data.status !== undefined) updateData.Status = data.status;

  try {
    const employee = await prisma.employees.update({
      where: {
        Id: BigInt(id),
        Status: {
          not: STATUS.DELETED,
        },
      },
      data: updateData,
    });

    return transformEmployeeResponse(employee);
  } catch (error: any) {
    handleUniqueConstraintError(error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
    }
    return null;
  }
};

export const deleteEmployee = async (id: string, deletedBy: string): Promise<boolean> => {
  try {
    await prisma.employees.update({
      where: {
        Id: BigInt(id),
        Status: {
          not: STATUS.DELETED,
        },
      },
      data: {
        Status: STATUS.DELETED,
        ModifiedBy: deletedBy,
        ModifiedOn: new Date(),
      },
    });

    return true;
  } catch (error) {
    return false;
  }
};

export const isEmployeeCodeExists = async (employeeCode: string, excludeId?: string): Promise<boolean> => {
  if (!employeeCode) return false;
  const whereCondition: any = {
    EmployeeCode: employeeCode,
    Status: { not: STATUS.DELETED },
  };
  if (excludeId) {
    whereCondition.Id = { not: BigInt(excludeId) };
  }
  const employee = await prisma.employees.findFirst({ where: whereCondition });
  return !!employee;
};

export const isEmployeeEmailExists = async (email: string, excludeId?: string): Promise<boolean> => {
  if (!email) return false;

  const whereCondition: any = {
    Email: email,
    Status: STATUS.ACTIVE,
  };

  if (excludeId) {
    whereCondition.Id = {
      not: BigInt(excludeId),
    };
  }

  const employee = await prisma.employees.findFirst({
    where: whereCondition,
  });

  return !!employee;
};

export const isEmployeePhoneExists = async (phone: string, excludeId?: string): Promise<boolean> => {
  if (!phone) return false;

  const whereCondition: any = {
    Phone: phone,
    Status: STATUS.ACTIVE,
  };

  if (excludeId) {
    whereCondition.Id = {
      not: BigInt(excludeId),
    };
  }

  const employee = await prisma.employees.findFirst({
    where: whereCondition,
  });

  return !!employee;
};

export const isEmployeeNationalIdExists = async (nationalId: string, excludeId?: string): Promise<boolean> => {
  if (!nationalId) return false;

  const whereCondition: any = {
    NationalId: nationalId,
    Status: STATUS.ACTIVE,
  };

  if (excludeId) {
    whereCondition.Id = {
      not: BigInt(excludeId),
    };
  }

  const employee = await prisma.employees.findFirst({
    where: whereCondition,
  });

  return !!employee;
};

export const findDeletedEmployeeByCode = async (employeeCode: string): Promise<any> => {
  const employee = await prisma.employees.findFirst({
    where: {
      EmployeeCode: employeeCode,
      Status: STATUS.DELETED,
    },
  });

  return employee;
};

export const findInactiveEmployeeByCode = async (employeeCode: string): Promise<any> => {
  const employee = await prisma.employees.findFirst({
    where: {
      EmployeeCode: employeeCode,
      Status: STATUS.INACTIVE,
    },
  });

  return employee;
};

export const findDeletedEmployeeByEmail = async (email: string): Promise<any> => {
  const employee = await prisma.employees.findFirst({
    where: {
      Email: email,
      Status: STATUS.DELETED,
    },
  });

  return employee;
};

export const findDeletedEmployeeByPhone = async (phone: string): Promise<any> => {
  const employee = await prisma.employees.findFirst({
    where: {
      Phone: phone,
      Status: STATUS.DELETED,
    },
  });

  return employee;
};

export const findDeletedEmployeeByNationalId = async (nationalId: string): Promise<any> => {
  const employee = await prisma.employees.findFirst({
    where: {
      NationalId: nationalId,
      Status: STATUS.DELETED,
    },
  });

  return employee;
};

export const isEmployeeUserIdExists = async (userId: string, excludeId?: string): Promise<boolean> => {
  if (!userId) return false;

  const whereCondition: any = {
    UserId: BigInt(userId),
    Status: STATUS.ACTIVE,
  };

  if (excludeId) {
    whereCondition.Id = {
      not: BigInt(excludeId),
    };
  }

  const employee = await prisma.employees.findFirst({
    where: whereCondition,
  });

  return !!employee;
};

export const isUserIdLinkedToActiveEmployee = async (userId: string, excludeId?: string): Promise<boolean> => {
  if (!userId) return false;

  const whereCondition: any = {
    UserId: BigInt(userId),
    Status: STATUS.ACTIVE,
  };

  if (excludeId) {
    whereCondition.Id = {
      not: BigInt(excludeId),
    };
  }

  const employee = await prisma.employees.findFirst({
    where: whereCondition,
  });

  return !!employee;
};

export const findDeletedEmployeeByUserId = async (userId: string): Promise<any> => {
  const employee = await prisma.employees.findFirst({
    where: {
      UserId: BigInt(userId),
      Status: STATUS.DELETED,
    },
  });

  return employee;
};

export const findInactiveEmployeeByUserId = async (userId: string): Promise<any> => {
  const employee = await prisma.employees.findFirst({
    where: {
      UserId: BigInt(userId),
      Status: STATUS.INACTIVE,
    },
  });

  return employee;
};

export const getEmployeesCount = async (excludeDeleted: boolean = true): Promise<number> => {
  const where: any = {};
  if (excludeDeleted) {
    where.Status = { not: STATUS.DELETED };
  }
  const total = await prisma.employees.count({ where });
  return total;
};

export const reactivateEmployee = async (
  id: string,
  data: CreateEmployeeRequest,
  reactivatedBy: string
): Promise<Employee> => {
  const updateData: any = {
    FirstName: data.firstName?.trim().substring(0, 100) || '',
    LastName: data.lastName?.trim().substring(0, 100) || '',
    UserName: data.userName?.trim().substring(0, 100) || null,
    Email: data.email?.trim().substring(0, 100) || null,
    Phone: data.phone?.trim().substring(0, 20) || null,
    NationalId: data.nationalId?.trim().substring(0, 20) || null,
    Address: data.address?.trim().substring(0, 500) || null,
    MaritalStatus: data.maritalStatus?.trim().substring(0, 5) || null,
    Gender: data.gender?.trim().substring(0, 10) || null,
    Status: STATUS.ACTIVE,
    ModifiedBy: reactivatedBy,
    ModifiedOn: new Date(),
  };

  if (data.userId) {
    updateData.UserId = BigInt(data.userId);
  }

  if (data.dateOfBirth) {
    updateData.DateOfBirth = new Date(data.dateOfBirth);
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (data.nationalId) {
        await tx.employees.updateMany({
          where: {
            NationalId: data.nationalId,
            Status: {
              in: [STATUS.DELETED, STATUS.INACTIVE]
            },
            Id: {
              not: BigInt(id)
            }
          },
          data: {
            NationalId: null
          }
        });
      }

      if (data.email) {
        await tx.employees.updateMany({
          where: {
            Email: data.email,
            Status: {
              in: [STATUS.DELETED, STATUS.INACTIVE]
            },
            Id: {
              not: BigInt(id)
            }
          },
          data: {
            Email: null
          }
        });
      }

      if (data.phone) {
        await tx.employees.updateMany({
          where: {
            Phone: data.phone,
            Status: {
              in: [STATUS.DELETED, STATUS.INACTIVE]
            },
            Id: {
              not: BigInt(id)
            }
          },
          data: {
            Phone: null
          }
        });
      }
    });

    const employee = await prisma.employees.update({
      where: {
        Id: BigInt(id),
      },
      data: updateData,
    });

    return transformEmployeeResponse(employee);
  } catch (error: any) {
    handleUniqueConstraintError(error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
    }
    throw error;
  }
};

export const findLinkedEmployeeUserIds = async (): Promise<string[]> => {
  const employees = await prisma.employees.findMany({
    where: { 
      Status: STATUS.ACTIVE,
      UserId: { not: null }
    },
    select: {
      Id: true,
      UserId: true,
      EmployeeCode: true,
      Status: true,
    },
  });

  const result = employees
    .map((emp) => {
      if (emp.UserId === null || emp.UserId === undefined) {
        return null;
      }
      try {
        return emp.UserId.toString();
      } catch (error) {
        return null;
      }
    })
    .filter((userId): userId is string => userId != null && userId.trim() !== "");

  return result;
};


