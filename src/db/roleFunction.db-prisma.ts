import prisma from "../config/prisma.config";
import { generateId } from "../utils/id.generator";
import * as functionDb from "../db/function.prisma";
import { QUERY_CONSTANTS, STATUS } from "../constant";
import { AppError } from "../utils/AppError";
import { RoleFunctionResponse, RoleFunctionSpResponse } from "../types/response";

export interface RoleFunction {
  Id: bigint;
  RoleId: bigint;
  FunctionId: bigint;
  TableName: string | null;
  Create: boolean;
  Read: boolean;
  Update: boolean;
  Delete: boolean;
  Status: string;
  CreatedOn: Date | string | null;
  CreatedBy: string;
  ModifiedOn: Date | string | null;
  ModifiedBy: string;
}

/**
 * Get list of FunctionIds by RoleId
 */
export async function getFunctionIdsByRoleId(
  roleId: bigint
): Promise<bigint[]> {
  const mappings = await prisma.role_function.findMany({
    where: {
      RoleId: roleId,
      Status:
        STATUS.ACTIVE || STATUS.PENDING || STATUS.EXPIRED || STATUS.REVOKED,
    },
    select: { FunctionId: true },
  });
  return mappings.map((m: { FunctionId: bigint }) => m.FunctionId);
}

/**
 * Delete all role_function mappings by RoleId
 */
export async function deleteRoleFunction(
  roleFunctionId: bigint,
  userName: string
): Promise<void> {
  const existing = await prisma.role_function.findUnique({
    where: { Id: roleFunctionId },
  });
  if (!existing) {
    throw AppError.notFound("Role function mapping not found");
  }
  await prisma.role_function.update({
    where: { Id: roleFunctionId },
    data: {
      Status: "DEL",
      ModifiedBy: userName,
      ModifiedOn: new Date(),
    },
  });
}

export async function countRoleFunctions(
  roleId: bigint,
  search: string = "",
  PId?: bigint
): Promise<number> {
  const whereConditions: any = {
    RoleId: roleId,
    Status: STATUS.ACTIVE,
  };

  if (search || PId !== undefined) {
    const functions = await functionDb.getFilteredFunctions(search, PId);
    const functionIds = functions.map((f) => f.id);
    if (functionIds.length === 0) return 0;
    whereConditions.FunctionId = { in: functionIds };
  }

  return prisma.role_function.count({
    where: whereConditions,
  });
}

/**
 * Create a new role_function mapping
 */
export async function createRoleFunction(data: {
  roleId: bigint;
  functionId: bigint;
  tableName: string | null;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
  userName: string;
  status?: string;
}): Promise<RoleFunctionResponse> {
  const id = BigInt(generateId());

  const functionInfo = await prisma.functions.findUnique({
    where: { Id: data.functionId },
    select: { Name: true, Code: true }
  });
  
  await prisma.role_function.create({
    data: {
      Id: id,
      RoleId: data.roleId,
      FunctionId: data.functionId,
      TableName: functionInfo?.Name,
      Create: data.create,
      Read: data.read,
      Update: data.update,
      Delete: data.delete,
      Status: data.status || STATUS.ACTIVE,
      CreatedBy: data.userName,
      CreatedOn: new Date(),
    },
  });

  return {
    id: id.toString(),
    functionId: data.functionId.toString(),
    functionName: functionInfo?.Name || null,
    functionCode: functionInfo?.Code || null,
    tableName: functionInfo?.Name,
    create: data.create,
    read: data.read,
    update: data.update,
    delete: data.delete,
    status: data.status || STATUS.ACTIVE,
    roleId: data.roleId.toString(),
  };
}

export async function updateRoleFunction(
  functionId: string,
  roleId: string,
  tableName: string,
  create: boolean,
  read: boolean,
  update: boolean,
  del: boolean,
  userId: string,
  status: string
) {
  let role_function = await prisma.role_function.findFirst({
    where: { RoleId: BigInt(roleId), FunctionId: BigInt(functionId) },
  });
  if (!role_function) {
    return;
  }
  await prisma.role_function.update({
    where: { Id: role_function.Id },
    data: {
      ModifiedBy: userId,
      ModifiedOn: new Date(),
      Create: create,
      Read: read,
      Update: update,
      Delete: del,
      Status: status ?? STATUS.ACTIVE,
    },
  });
}

/**
 * Get permission details of each function by RoleId
 */
export async function getRoleFunctionDetailsByRoleId(
  roleId: bigint,
  filterStatus?: string
) {
  const rawResults = await prisma.role_function.findMany({
    where: { RoleId: roleId, Status: filterStatus },
    select: {
      Id: true,
      FunctionId: true,
      TableName: true,
      Create: true,
      Read: true,
      Update: true,
      Delete: true,
      Status: true,
    },
  });

  return rawResults.map((rf) => ({
    ...rf,
    Create: rf.Create ?? false,
    Read: rf.Read ?? false,
    Update: rf.Update ?? false,
    Delete: rf.Delete ?? false,
  }));
}

export async function findPermission(roleIds: bigint[], functionId: bigint) {
  return prisma.role_function.findFirst({
    where: {
      RoleId: { in: roleIds },
      FunctionId: functionId,
      Status: STATUS.ACTIVE,
    },
    select: {
      Create: true,
      Read: true,
      Update: true,
      Delete: true,
    },
  });
}

export async function findActiveRoleFunctionsByRoleIds(
  roleIds: bigint[]
): Promise<RoleFunction[][]> {
  return Promise.all(
    roleIds.map((roleId) =>
      prisma.role_function.findMany({
        where: { RoleId: roleId, Status: STATUS.ACTIVE },
        select: {
          Id: true,
          RoleId: true,
          FunctionId: true,
          TableName: true,
          Create: true,
          Read: true,
          Update: true,
          Delete: true,
          Status: true,
          CreatedOn: true,
          CreatedBy: true,
          ModifiedOn: true,
          ModifiedBy: true,
        },
        distinct: ["FunctionId"],
      })
    )
  ) as Promise<RoleFunction[][]>;
}

export async function findActiveRoleFunctionsByRoleId(
  roleId: string,
  offset: number,
  limit: number,
  search: string = ""
) {
  if (!search) {
    return prisma.role_function.findMany({
      where: { RoleId: BigInt(roleId), Status: STATUS.ACTIVE },
      select: {
        Id: true,
        FunctionId: true,
        TableName: true,
        Create: true,
        Read: true,
        Update: true,
        Delete: true,
        Status: true,
      },
      skip: offset,
      take: limit,
      orderBy: { FunctionId: "asc" },
    });
  }

  const functions = await prisma.functions.findMany({
    where: {
      OR: [
        { Name: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
        { Code: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
      ],
    },
    select: { Id: true },
  });
  const functionIds = functions.map((f: { Id: BigInt }) => f.Id);
  if (functionIds.length === 0) return [];
  return prisma.role_function.findMany({
    where: {
      RoleId: BigInt(roleId),
      Status: STATUS.ACTIVE,
      FunctionId: { in: functionIds.map((id) => Number(id)) },
    },
    select: {
      Id: true,
      FunctionId: true,
      TableName: true,
      Create: true,
      Read: true,
      Update: true,
      Delete: true,
      Status: true,
    },
    skip: offset,
    take: limit,
    orderBy: { FunctionId: "asc" },
  });
}

export async function findRoleFunctionByRoleAndFunction(
  roleId: string,
  functionId: string
) {
  return prisma.role_function.findFirst({
    where: {
      RoleId: BigInt(roleId),
      FunctionId: BigInt(functionId),
    },
  });
}

export async function updateRoleFunctionById(
  id: bigint,
  data: Partial<RoleFunction>
) {
  return prisma.role_function.update({
    where: { Id: id },
    data: {
      FunctionId: data.FunctionId ? BigInt(data.FunctionId) : undefined,
      TableName: data.TableName,
      Create: data.Create,
      Read: data.Read,
      Update: data.Update,
      Delete: data.Delete,
      Status: data.Status,
    },
  });
}

export async function getRoleFunctionsByRoleAndLevel(
  roleId: bigint,
  level?: number,
  functionId?: bigint,
  filterStatus?: string | string[]
): Promise<RoleFunctionResponse[]> {
  const statuses = filterStatus ? 
    (Array.isArray(filterStatus) ? filterStatus : [filterStatus]) : 
    [STATUS.ACTIVE, STATUS.INACTIVE];
  
  const levelParam = functionId ? null : level;
  const functionIdParam = functionId || null;
  
  const results: RoleFunctionSpResponse[] = await prisma.$queryRaw`
    SELECT * FROM identity.get_role_functions_by_role_and_level(
      ${roleId}::bigint, 
      ${levelParam}::integer, 
      ${functionIdParam}::bigint,
      ${statuses}::text[]
    )
  `;

  return results.map(transformRoleFunctionSpResponse);
}

function transformRoleFunctionSpResponse(row: RoleFunctionSpResponse): RoleFunctionResponse {
  return {
    id: row.id?.toString() || undefined,
    functionId: row.functionId.toString(),
    functionName: row.functionName || '',
    functionCode: row.functionCode || '',
    tableName: row.tableName || null,
    create: row.create || false,
    read: row.read || false,
    update: row.update || false,
    delete: row.delete || false,
    status: row.status || 'ACT',
    roleId: row.roleId.toString(),
    level: row.level || 0,
    parentId: row.parentId?.toString() || null
  };
}