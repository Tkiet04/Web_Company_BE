import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { UpdateRoleData, CreateRoleData } from "../types/express/role";
import { GetAllRolesRequest } from "../types/request";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";

export type Role = {
  id: string;
  name?: string | null;
  description: string;
  isSystemRole: boolean;
  status?: string | null;
  userCount?: number;
  createdOn?: Date | null;
  createdBy: string;
  modifiedOn?: Date | null;
  modifiedBy?: string | null;
};

export const findRoleById = async (id: string): Promise<Role | null> => {
  const role = await prisma.roles.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });

  if (!role) return null;

  return {
    id: role.Id.toString(),
    name: role.Name,
    description: role.Description ?? "",
    isSystemRole: role.IsSystemRole ?? false,
    status: role.Status,
    createdOn: role.CreatedOn,
    createdBy: role.CreatedBy ?? "",
    modifiedOn: role.ModifiedOn,
    modifiedBy: role.ModifiedBy,
  };
};

export const findByName = async (name: string) => {
  const result = await prisma.roles.findFirst({
    where: { Name: name, Status: { not: STATUS.DELETED } },
  });

  return result;
};

export const findByNameExcludingSelf = async (name: string, id: number) => {
  const result = await prisma.roles.findFirst({
    where: { Name: name, Status: { not: STATUS.DELETED }, Id: { not: id } },
  });

  return result;
};

export const findAllRole = async (
  req: GetAllRolesRequest
): Promise<{
  data: Role[];
  pageNum: number;
  pageSize: number;
  total: number;
}> => {
  const {
    isSystemRole,
    status = "",
    search = "",
    pageNum = 1,
    pageSize = 10,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirectionAsc,
  } = req;

  const skip = (pageNum - 1) * pageSize;
  const take = pageSize;

  const where: Prisma.rolesWhereInput = {};

  const statusList = status
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");

  if (statusList.length > 0) {
    where.Status = { in: statusList as any };
  } else {
    where.Status = { not: STATUS.DELETED };
  }

  if (isSystemRole !== undefined) {
    where.IsSystemRole = isSystemRole;
  }

  if (search && search.trim() !== "") {
    where.OR = [
      { Name: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
      { Description: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
    ];
  }

  const orderBy: Prisma.rolesOrderByWithRelationInput = {
    [sortBy]: sortDirection,
  };

  const [data, total] = await Promise.all([
    prisma.roles.findMany({ where, skip, take, orderBy }),
    prisma.roles.count({ where }),
  ]);

  const roleIds = data.map((role: any) => role.Id);

  let userCountMap: Record<number, number> = {};
  if (roleIds.length > 0) {
    const userCounts = await prisma.user_role.groupBy({
      by: ["RoleId"],
      where: {
        Status: { not: STATUS.DELETED },
        RoleId: { in: roleIds },
      },
      _count: { UserId: true },
    });
    userCountMap = userCounts.reduce((acc, c) => {
      acc[Number(c.RoleId)] = c._count.UserId;
      return acc;
    }, {} as Record<number, number>);
  }

  return {
    data: data.map((role: any) => ({
      id: role.Id.toString(),
      name: role.Name,
      description: role.Description,
      isSystemRole: role.IsSystemRole,
      status: role.Status,
      createdOn: role.CreatedOn,
      createdBy: role.CreatedBy,
      modifiedOn: role.ModifiedOn,
      modifiedBy: role.ModifiedBy,
      userCount: userCountMap[role.Id] || 0,
    })),
    pageNum,
    pageSize,
    total,
  };
};

export const create = async (data: CreateRoleData): Promise<Role> => {
  const role = await prisma.roles.create({
    data: {
      Id: BigInt(data.id),
      Name: data.name,
      Description: data.description,
      IsSystemRole: data.isSystemRole ?? false,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
    },
  });

  return {
    id: role.Id.toString(),
    name: role.Name,
    description: role.Description ?? "",
    isSystemRole: role.IsSystemRole ?? false,
    status: role.Status,
    createdOn: role.CreatedOn,
    createdBy: role.CreatedBy ?? "",
    modifiedOn: role.ModifiedOn,
    modifiedBy: role.ModifiedBy,
  };
};

export const update = async (
  id: string,
  data: UpdateRoleData
): Promise<Role | null> => {
  const existing = await prisma.roles.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });

  if (!existing) return null;

  const role = await prisma.roles.update({
    where: { Id: BigInt(id) },
    data: {
      Name: data.name,
      Description: data.description,
      IsSystemRole: data.isSystemRole,
      Status: data.status,
      ModifiedOn: new Date(),
      ModifiedBy: data.modifiedBy,
    },
  });

  return {
    id: role.Id.toString(),
    name: role.Name,
    description: role.Description ?? "",
    isSystemRole: role.IsSystemRole ?? false,
    status: role.Status,
    createdOn: role.CreatedOn,
    createdBy: role.CreatedBy ?? "",
    modifiedOn: role.ModifiedOn,
    modifiedBy: role.ModifiedBy,
  };
};

export const remove = async (
  id: string,
  modifiedBy: string
): Promise<boolean> => {
  const role = await prisma.roles.findUnique({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });

  if (!role) return false;

  await prisma.roles.update({
    where: { Id: BigInt(id) },
    data: {
      Status: "DEL",
      ModifiedBy: modifiedBy,
      ModifiedOn: new Date(),
    },
  });

  return true;
};

export async function findAllRoleByUser(userId: string) {
  return prisma.user_role.findMany({ where: { UserId: BigInt(userId) } });
}
