import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.config";
import { GetAllFunctionsRequest } from "../types/request/function";
import { Function } from "../types/response/function";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";
import {
  CreateFunctionData,
  UpdateFunctionData,
} from "../types/express/function";

export const findAllFunctions = async (req: GetAllFunctionsRequest) => {
  const {
    status = "",
    search = "",
    module = "",
    category = "",
    pid = "",
    level,
    pageNum = DEFAULT_PAGINATION.pageNum,
    pageSize = DEFAULT_PAGINATION.pageSize,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirection,
  } = req;

  // Chuẩn hóa
  const safeSortByKey = sortBy?.trim() || "createdOn";
  const safeSortDirection = sortDirection?.trim().toLowerCase() === DEFAULT_PAGINATION.sortDirectionAsc ? DEFAULT_PAGINATION.sortDirectionAsc : DEFAULT_PAGINATION.sortDirectionDesc;

  // Map tên field từ FE sang tên cột DB
  const COLUMN_DB_MAP: Record<string, string> = {
    name: "Name",
    code: "Code",
    module: "Module",
    category: "Category",
    status: "Status",
    createdOn: "CreatedOn",
    modifiedOn: "ModifiedOn",
    level: "Level",
  };
  
  const safeSortBy = COLUMN_DB_MAP[safeSortByKey] || "CreatedOn";

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  // Xử lý các điều kiện WHERE
  const whereConditions: string[] = [`f."Status" != '${STATUS.DELETED}'`];

  // Trạng thái
  let statusList: string[] | undefined = undefined;
  if (status) {
    statusList = status.split(",").map((s) => s.trim());
    const statusValues = statusList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`f."Status" IN (${statusValues})`);
  }

  // Tìm kiếm theo tên / mã / mô tả
  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(f."Name") LIKE LOWER('${term}') OR
      LOWER(f."Code") LIKE LOWER('${term}') OR
      LOWER(f."Description") LIKE LOWER('${term}')
    )`);
  }

  // Bộ lọc module
  if (module && module.trim()) {
    whereConditions.push(`LOWER(f."Module") LIKE LOWER('%${module.trim()}%')`);
  }

  // Bộ lọc category
  if (category && category.trim()) {
    whereConditions.push(`LOWER(f."Category") LIKE LOWER('%${category.trim()}%')`);
  }

  // Bộ lọc pid
  if (pid && !isNaN(Number(pid))) {
    whereConditions.push(`f."PId" = ${BigInt(pid)}`);
  }

  // Bộ lọc level
  if (level !== undefined && !isNaN(Number(level))) {
    whereConditions.push(`f."Level" = ${Number(level)}`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  // Truy vấn danh sách functions
  const functionsRaw = await prisma.$queryRaw<
    {
      Id: bigint;
      Name: string;
      Code: string;
      Description: string;
      Module: string;
      Category: string;
      PId: bigint | null;
      Level: number;
      Status: string;
      CreatedOn: Date;
      CreatedBy: string | null;
      ModifiedOn: Date | null;
      ModifiedBy: string | null;
    }[]
  >(Prisma.sql`
    SELECT 
      f."Id", f."Name", f."Code", f."Description",
      f."Module", f."Category", f."PId", f."Level", f."Status",
      f."CreatedOn", f."CreatedBy", f."ModifiedOn", f."ModifiedBy"
    FROM "identity"."functions" f
    ${Prisma.raw(whereClause)}
    ORDER BY f."${Prisma.raw(safeSortBy)}" ${Prisma.raw(safeSortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `);

  // Truy vấn tổng số bản ghi
  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "identity"."functions" f
    ${whereClause}
  `);

  const total = totalRaw?.[0]?.count || 0;

  const transformedFunctions = functionsRaw.map((func) => ({
    id: func.Id.toString(),
    name: func.Name,
    code: func.Code,
    description: func.Description,
    module: func.Module,
    category: func.Category,
    pid: func.PId !== null ? func.PId.toString() : null,
    level: func.Level,
    status: func.Status,
    createdOn: func.CreatedOn,
    createdBy: func.CreatedBy,
    modifiedOn: func.ModifiedOn,
    modifiedBy: func.ModifiedBy,
  }));

  return {
    pageNum,
    pageSize,
    total,
    data: transformedFunctions,
  };
};

export const create = async (data: CreateFunctionData): Promise<Function> => {
  const func = await prisma.functions.create({
    data: {
      Id: BigInt(data.id),
      Name: data.name,
      Code: data.code,
      Description: data.description,
      Module: data.module,
      Category: data.category,
      PId: data.pid && data.pid.trim() !== "" ? BigInt(data.pid) : null,
      Level: data.level,
      Status: data.status,
      CreatedOn: new Date(),
      CreatedBy: data.createdBy,
    },
  });
  return {
    id: func.Id.toString(),
    name: func.Name,
    code: func.Code,
    description: func.Description,
    module: func.Module,
    category: func.Category,
    pid: func.PId ? func.PId.toString() : null,
    level: func.Level ?? 1,
    status: func.Status ?? "ACT",
    createdOn: func.CreatedOn,
    createdBy: func.CreatedBy,
    modifiedOn: func.ModifiedOn ?? null,
    modifiedBy: func.ModifiedBy ?? null,
  };
};

export const findFunctionByCode = async (code: string) => {
  return prisma.functions.findFirst({ where: { Code: code, Status: {not: STATUS.DELETED}} });
};

export const findFunctionByName = async (name: string) => {
  return prisma.functions.findFirst({ where: { Name: name, Status: { not: STATUS.DELETED }} });
};

export const update = async (
  id: string,
  data: UpdateFunctionData
): Promise<Function | null> => {
  const existing = await prisma.functions.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });

  if (!existing) return null;

  const func = await prisma.functions.update({
    where: { Id: BigInt(id) },
    data: {
      Name: data.name,
      Description: data.description,
      Code: data.code,
      Module: data.module,
      Category: data.category,
      Status: data.status,
      ModifiedOn: new Date(),
      ModifiedBy: data.modifiedBy,
    },
  });

  return {
    id: func.Id.toString(),
    name: func.Name,
    description: func.Description ?? "",
    code: func.Code,
    module: func.Module ?? "",
    category: func.Category ?? null,
    pid: func.PId ? func.PId.toString() : null,
    level: func.Level ?? 1,
    status: func.Status,
    createdOn: func.CreatedOn,
    createdBy: func.CreatedBy,
    modifiedOn: func.ModifiedOn,
    modifiedBy: func.ModifiedBy,
  };
};

export const findFunctionById = async (
  id: string
): Promise<Function | null> => {
  const result = await prisma.functions.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });

  if (!result) return null;
  return {
    id: result.Id.toString(),
    name: result.Name,
    code: result.Code,
    description: result.Description,
    module: result.Module,
    category: result.Category,
    pid: result.PId?.toString() ?? null,
    level: result.Level ?? 1,
    status: result.Status ?? STATUS.ACTIVE,
    createdOn: result.CreatedOn,
    createdBy: result.CreatedBy,
    modifiedOn: result.ModifiedOn,
    modifiedBy: result.ModifiedBy,
  };
};

export async function findFunctionsByIds(
  ids: string[] | string
): Promise<Function[]> {
  const idArray = Array.isArray(ids) ? ids : [ids];
  const results = await prisma.functions.findMany({
    where: {
      Id: { in: idArray.map((id) => BigInt(id)) },
      Status: { not: STATUS.DELETED }
    },
  });
  return results.map((result) => ({
    id: result.Id.toString(),
    name: result.Name ?? "",
    code: result.Code,
    description: result.Description ?? "",
    module: result.Module ?? "",
    category: result.Category ?? null,
    pid: result.PId?.toString() ?? null,
    level: result.Level ?? 0,
    status: result.Status ?? STATUS.ACTIVE,
    createdOn: result.CreatedOn,
    createdBy: result.CreatedBy ?? "",
    modifiedOn: result.ModifiedOn ?? null,
    modifiedBy: result.ModifiedBy ?? null,
  }));
}

export async function findAllActiveFunctions(): Promise<Function[]> {
  const results = await prisma.functions.findMany({
    where: { Status: STATUS.ACTIVE },
  });
  return results.map((result) => ({
    id: result.Id.toString(),
    name: result.Name ?? "",
    code: result.Code,
    description: result.Description ?? "",
    module: result.Module ?? "",
    category: result.Category ?? null,
    pid: result.PId?.toString() ?? null,
    level: result.Level ?? 0,
    status: result.Status ?? STATUS.ACTIVE,
    createdOn: result.CreatedOn,
    createdBy: result.CreatedBy ?? "",
    modifiedOn: result.ModifiedOn ?? null,
    modifiedBy: result.ModifiedBy ?? null,
  }));
}

export async function isLeafFunction(functionId: bigint): Promise<boolean> {
  const childrenCount = await prisma.functions.count({
    where: {
      PId: functionId,
      Status: STATUS.ACTIVE,
    },
  });
  return childrenCount === 0;
}

export async function getAncestorFunctionIds(
  functionId: bigint
): Promise<bigint[]> {
  const ancestors: bigint[] = [];
  let currentId: bigint | null = functionId;
  while (currentId) {
    const fn: { PId: bigint | null } | null = await prisma.functions.findUnique(
      {
        where: { Id: currentId },
        select: { PId: true },
      }
    );
    if (!fn || fn.PId === null) break;
    ancestors.push(fn.PId);
    currentId = fn.PId;
  }
  return ancestors;
}

export async function findActiveFunctionsByIds(
  functionIds: bigint[]
): Promise<Function[]> {
  const results = await prisma.functions.findMany({
    where: { Id: { in: functionIds }, Status: STATUS.ACTIVE },
  });
  return results.map((result) => ({
    id: result.Id.toString(),
    name: result.Name ?? "",
    code: result.Code,
    description: result.Description ?? "",
    module: result.Module ?? "",
    category: result.Category ?? null,
    pid: result.PId?.toString() ?? null,
    level: result.Level ?? 0,
    status: result.Status ?? STATUS.ACTIVE,
    createdOn: result.CreatedOn,
    createdBy: result.CreatedBy ?? "",
    modifiedOn: result.ModifiedOn ?? null,
    modifiedBy: result.ModifiedBy ?? null,
  }));
}

export async function findActiveFunctionByCode(
  functionCode: string
): Promise<Function | null> {
  const result = await prisma.functions.findFirst({
    where: { Code: functionCode, Status: STATUS.ACTIVE },
  });
  if (!result) return null;
  return {
    id: result.Id.toString(),
    name: result.Name ?? "",
    code: result.Code,
    description: result.Description ?? "",
    module: result.Module ?? "",
    category: result.Category ?? null,
    pid: result.PId?.toString() ?? null,
    level: result.Level ?? 0,
    status: result.Status ?? STATUS.ACTIVE,
    createdOn: result.CreatedOn,
    createdBy: result.CreatedBy ?? "",
    modifiedOn: result.ModifiedOn ?? null,
    modifiedBy: result.ModifiedBy ?? null,
  };
}

export async function getFilteredFunctions(
  search: string,
  pid?: bigint
): Promise<Function[]> {
  const whereClause: any = {
    Status: STATUS.ACTIVE,
  };
  if (search) {
    whereClause.OR = [
      { Name: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
      { Code: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
    ];
  }
  if (pid !== undefined) {
    whereClause.PId = pid;
  }
  const results = await prisma.functions.findMany({
    where: whereClause,
  });
  return results.map((result) => ({
    id: result.Id.toString(),
    name: result.Name ?? "",
    code: result.Code,
    description: result.Description ?? "",
    module: result.Module ?? "",
    category: result.Category ?? null,
    pid: result.PId?.toString() ?? null,
    level: result.Level ?? 0,
    status: result.Status ?? STATUS.ACTIVE,
    createdOn: result.CreatedOn,
    createdBy: result.CreatedBy ?? "",
    modifiedOn: result.ModifiedOn ?? null,
    modifiedBy: result.ModifiedBy ?? null,
  }));
}
