import { PrismaClient } from "@prisma/client";
import { CodeType } from "../types/response/codeType";
import prisma from "../config/prisma.config";
import { STATUS } from "../constant/status.constant";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS } from "../constant/common.constant";

export async function getAllGroups() {
  return prisma.code_type.findMany({
    distinct: ["Group"],
    select: { Group: true },
    where: {
      Group: { not: null },
      Status: { not: STATUS.DELETED },
    },
    orderBy: {
      Group: DEFAULT_PAGINATION.sortDirectionAsc,
    },
  });
}
export async function getCodeTypesByGroup(
  group: string,
  pageNum: number,
  pageSize: number,
  search?: string,
  status?: string[]
): Promise<{ data: CodeType[]; total: number }> {
  const whereClause: any = {
    Group: group,
    Status: { not: STATUS.DELETED },
  };

  if (search) {
    whereClause.OR = [
      { Name: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
      { Description: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
    ];
  }

  if (status && status.length > 0) {
    whereClause.AND = whereClause.AND || [];
    whereClause.AND.push({ Status: { in: status } });
  }

  const [data, total] = await Promise.all([
    prisma.code_type.findMany({
      where: whereClause,
      skip: (pageNum - 1) * pageSize,
      take: pageSize,
      orderBy: { CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc },
    }),
    prisma.code_type.count({
      where: whereClause,
    }),
  ]);

  return {
    data: data.map((item) => ({
      Id: item.Id.toString(),
      Name: item.Name || undefined,
      Description: item.Description || undefined,
      Status: item.Status || undefined,
      Group: item.Group || undefined,
      Note: item.Note || undefined,
      CreatedOn: item.CreatedOn || undefined,
      CreatedBy: item.CreatedBy || undefined,
      CanDelete: item.CanDelete ?? false,
      CanEdit: item.CanEdit ?? false,
    })),
    total,
  };
}

export async function getCodeTypeGroupsWithItems(prisma: PrismaClient) {
  const all = await prisma.code_type.findMany({
    where: { Status: { not: STATUS.DELETED } },
    orderBy: [{ Group: DEFAULT_PAGINATION.sortDirectionAsc }],
  });

  const grouped = all.reduce((acc, item) => {
    const groupKey = item.Group || "UNGROUPED";
    if (!acc[groupKey]) acc[groupKey] = [];
    acc[groupKey].push({
      Id: item.Id.toString(),
      Name: item.Name || undefined,
      Description: item.Description || undefined,
      Status: item.Status || undefined,
      Group: item.Group || undefined,
      Note: item.Note || undefined,
      CreatedOn: item.CreatedOn || undefined,
      CreatedBy: item.CreatedBy || undefined,
      CanDelete: item.CanDelete || false,
      CanEdit: item.CanEdit || false,
    });
    return acc;
  }, {} as Record<string, CodeType[]>);

  return Object.entries(grouped).map(([group, codeTypes]) => ({
    group,
    codeTypes,
  }));
}
