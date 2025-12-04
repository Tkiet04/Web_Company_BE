import prisma from "../config/prisma.config";
import { STATUS } from "../constant";
import { SORT_DIRECTION } from "../constant/sort_direction.constant";
import {
  transformCategoryList,
  transformCategoryModel,
} from "../extensions/category/transform";

export const findById = async (id: string) => {
  const category = await prisma.categories.findFirst({
    where: {
      Id: Number(id),
      Status: { not: STATUS.DELETED },
    },
  });

  if (!category) return null;

  return transformCategoryModel(category);
};

export const findByCode = async (code: string) => {
  return prisma.categories.findFirst({
    where: { CategoryCode: code, Status: { not: STATUS.DELETED } },
  });
};

export const findByName = async (name: string) => {
  return prisma.categories.findFirst({
    where: { Name: name, Status: { not: STATUS.DELETED } },
  });
};

export const findByCodeExcludingId = async (code: string, id: string) => {
  return prisma.categories.findFirst({
    where: {
      CategoryCode: code,
      Id: { not: Number(id) },
      Status: { not: STATUS.DELETED },
    },
  });
};

export const findByNameExcludingId = async (name: string, id: string) => {
  return prisma.categories.findFirst({
    where: {
      Name: name,
      Id: { not: Number(id) },
      Status: { not: STATUS.DELETED },
    },
  });
};

export const create = async (data: {
  name: string;
  categoryCode: string;
  pid?: string;
  description?: string;
  note?: string;
  level?: number;
  createdBy: string;
}) => {
  // If there is a soft-deleted record with the same code or name, revive it instead of creating new
  const deletedDuplicate = await prisma.categories.findFirst({
    where: {
      Status: STATUS.DELETED,
      OR: [{ CategoryCode: data.categoryCode }, { Name: data.name }],
    },
  });
  if (deletedDuplicate) {
    const revived = await prisma.categories.update({
      where: { Id: Number(deletedDuplicate.Id) },
      data: {
        Name: data.name,
        CategoryCode: data.categoryCode,
        PId: data.pid ? BigInt(data.pid) : null,
        Description: data.description || "",
        Note: data.note || "",
        Level: data.level ?? 1,
        Status: STATUS.ACTIVE,
        ModifiedBy: data.createdBy,
        ModifiedOn: new Date(),
      },
    });
    return transformCategoryModel(revived);
  }

  const created = await prisma.categories.create({
    data: {
      Name: data.name,
      CategoryCode: data.categoryCode,
      PId: data.pid ? BigInt(data.pid) : null,
      Description: data.description || "",
      Note: data.note || "",
      Level: data.level ?? 1,
      Status: STATUS.ACTIVE,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
    },
  });

  return transformCategoryModel(created);
};

export const update = async (
  id: string,
  data: {
    name: string;
    categoryCode: string;
    pid?: string;
    description?: string;
    note?: string;
    level?: number;
    status?: string;
    modifiedBy: string;
  }
) => {
  // Remove conflicting soft-deleted duplicates before update to avoid unique constraint
  await prisma.categories.deleteMany({
    where: {
      Status: STATUS.DELETED,
      OR: [{ CategoryCode: data.categoryCode }, { Name: data.name }],
      NOT: { Id: Number(id) },
    },
  });

  const updated = await prisma.categories.update({
    where: { Id: Number(id) },
    data: {
      Name: data.name,
      CategoryCode: data.categoryCode,
      PId: data.pid ? BigInt(data.pid) : null,
      Description: data.description || "",
      Note: data.note || "",
      Level: data.level ?? undefined,
      Status: data.status,
      ModifiedBy: data.modifiedBy,
      ModifiedOn: new Date(),
    },
  });

  return transformCategoryModel(updated);
};

export const softDelete = async (id: string, modifiedBy: string) => {
  return prisma.categories.update({
    where: { Id: Number(id) },
    data: {
      Status: STATUS.DELETED,
      ModifiedBy: modifiedBy,
      ModifiedOn: new Date(),
    },
  });
};

export const findAll = async (filters: {
  startDate?: string;
  endDate?: string;
  status?: string;
  level?: number;
}) => {
  const where: any = { Status: { not: STATUS.DELETED } };
  if (filters.status) {
    where.Status = filters.status;
  }
  if (filters.level) {
    where.Level = Number(filters.level);
  }
  if (filters.startDate) {
    where.CreatedOn = {
      ...(where.CreatedOn || {}),
      gte: new Date(filters.startDate),
    };
  }
  if (filters.endDate) {
    where.CreatedOn = {
      ...(where.CreatedOn || {}),
      lte: new Date(filters.endDate),
    };
  }

  const rows = await prisma.categories.findMany({
    where,
    orderBy: { CategoryCode: SORT_DIRECTION.ASC},
  });

  return transformCategoryList(rows);
};

export const findAllCategoriesWithPagination = async (params: {
  pageNum: number;
  pageSize: number;
  search?: string;
  status?: string;
  level?: number;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}) => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    status,
    level,
    startDate,
    endDate,
    sortBy = "createdOn",
    sortDirection = "desc",
  } = params;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`c."Status" != '${STATUS.DELETED}'`];

  if (status && status.trim()) {
    whereConditions.push(`c."Status" = '${status.trim()}'`);
  }

  if (level !== undefined && !isNaN(Number(level))) {
    whereConditions.push(`c."Level" = ${Number(level)}`);
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(c."Name") LIKE LOWER('${term}') OR
      LOWER(c."CategoryCode") LIKE LOWER('${term}') OR
      LOWER(c."Description") LIKE LOWER('${term}')
    )`);
  }

  if (startDate) {
    whereConditions.push(`c."CreatedOn" >= '${startDate}'`);
  }

  if (endDate) {
    whereConditions.push(`c."CreatedOn" <= '${endDate}'`);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(" AND ")}`
    : "";

  // Map camelCase sort columns to PascalCase database columns
  const sortColumnMap: Record<string, string> = {
    "id": "Id",
    "name": "Name",
    "categoryCode": "CategoryCode",
    "description": "Description",
    "level": "Level",
    "status": "Status",
    "createdOn": "CreatedOn",
    "modifiedOn": "ModifiedOn"
  };

  const allowedSortColumns = new Set([
    "id", "name", "categoryCode", "description", "level", "status", "createdOn", "modifiedOn"
  ]);
  const sortColumn = allowedSortColumns.has(sortBy) ? sortBy : "createdOn";
  const sortDir = sortDirection === "asc" ? "asc" : "desc";
  const dbSortColumn = sortColumnMap[sortColumn];

  const rows = await prisma.$queryRawUnsafe<any[]>(`
    SELECT
      c."Id"::text as "id",
      c."Name" as "name",
      c."CategoryCode" as "categoryCode",
      c."PId"::text as "pid",
      c."Description" as "description",
      c."Note" as "note",
      c."Level" as "level",
      c."Status" as "status",
      c."CreatedBy" as "createdBy",
      c."CreatedOn"::text as "createdOn",
      c."ModifiedBy" as "modifiedBy",
      c."ModifiedOn"::text as "modifiedOn"
    FROM "sales"."categories" c
    ${whereClause}
    ORDER BY c."${dbSortColumn}" ${sortDir}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "sales"."categories" c
    ${whereClause}
  `);
  const total = totalRaw?.[0]?.count || 0;

  return {
    data: rows,
    total,
  };
};

export const findLevel1 = async () => {
  const rows = await prisma.categories.findMany({
    where: {
      Status: { not: STATUS.DELETED },
      OR: [{ Level: 1 }, { PId: null }],
    },
    orderBy: { Name: SORT_DIRECTION.ASC },
  });
  return transformCategoryList(rows);
};

export const findChildren = async (parentId: string) => {
  const rows = await prisma.categories.findMany({
    where: { PId: BigInt(parentId), Status: { not: STATUS.DELETED } },
    orderBy: { Name: SORT_DIRECTION.ASC },
  });
  return transformCategoryList(rows);
};

// Cascade status to all descendants of a category (not including the parent itself)
export const cascadeStatusToDescendants = async (
  parentId: string,
  status: string,
  modifiedBy: string
) => {
  // Gather all descendant ids breadth-first, regardless of their current status
  const descendantIdsNumbers: number[] = [];
  let currentParents: bigint[] = [BigInt(parentId)];

  while (currentParents.length > 0) {
    const children = await prisma.categories.findMany({
      where: { PId: { in: currentParents } },
      select: { Id: true },
    });

    if (children.length === 0) break;

    const levelIdsNumbers = children.map((c) => Number(c.Id));
    descendantIdsNumbers.push(...levelIdsNumbers);
    currentParents = children.map((c) => BigInt(c.Id as any));
  }

  if (descendantIdsNumbers.length === 0) return;

  // When setting to INA, do not override records already marked as DEL
  const whereClause: any =
    status === STATUS.INACTIVE
      ? { Id: { in: descendantIdsNumbers }, Status: { not: STATUS.DELETED } }
      : { Id: { in: descendantIdsNumbers } };

  await prisma.categories.updateMany({
    where: whereClause,
    data: { Status: status, ModifiedBy: modifiedBy, ModifiedOn: new Date() },
  });
};