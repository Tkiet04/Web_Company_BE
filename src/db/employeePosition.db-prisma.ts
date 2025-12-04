import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.config";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import { transformEmployeeWithPositionResponse } from "../extensions/user/transform";
import { CreateEmployeePositionRequest, GetAllEmployeesWithPositionsRequest } from "../types/request/employeePosition";

export const findAllEmployeesWithPositions = async (req: GetAllEmployeesWithPositionsRequest) => {
  const {
    pageNum = DEFAULT_PAGINATION,
    pageSize = DEFAULT_PAGINATION.pageSize,
    search,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirection,
    positionId,
    departmentId,
    startDateFrom,
    startDateTo
  } = req;

  const COLUMN_DB_MAP: Record<string, string> = {
    name: "e.\"FullName\"",
    code: "e.\"EmployeeCode\"",
    email: "e.\"Email\"",
    phone: "e.\"Phone\"",
    createdOn: "e.\"CreatedOn\"",
    modifiedOn: "e.\"ModifiedOn\"",
  };
  
  const safeSortBy = COLUMN_DB_MAP[sortBy] || "e.\"CreatedOn\"";
  const safeSortDirection = sortDirection?.toLowerCase() === DEFAULT_PAGINATION.sortDirectionAsc ? DEFAULT_PAGINATION.sortDirectionAsc : DEFAULT_PAGINATION.sortDirectionDesc;

  const safePageNum = Number(pageNum) || DEFAULT_PAGINATION.pageNum;
  const offset = (safePageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`e."Status" = '${STATUS.ACTIVE}'`];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(e."FullName") LIKE LOWER('${term}') OR
      LOWER(e."EmployeeCode") LIKE LOWER('${term}') OR
      LOWER(p."Title") LIKE LOWER('${term}') OR
      LOWER(d."Name") LIKE LOWER('${term}')
    )`);
  }

  if (positionId) {
    whereConditions.push(`ep."PositionId" = ${Number(positionId)}`);
  }

  if (departmentId) {
    whereConditions.push(`ep."DepartmentId" = ${Number(departmentId)}`);
  }

  if (startDateFrom && startDateFrom.trim()) {
    whereConditions.push(`DATE(ep."StartDate") >= '${startDateFrom.trim()}'`);
  }

  if (startDateTo && startDateTo.trim()) {
    whereConditions.push(`DATE(ep."StartDate") <= '${startDateTo.trim()}'`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

const employeesRaw = await prisma.$queryRaw<
  {
    Id: bigint;
    EmployeeCode: string;
    FullName: string;
    Status: string;
    CreatedOn: Date;
    ModifiedOn: Date | null;
    PositionId: bigint | null;
    PositionTitle: string | null;
    PositionCode: string | null;
    DepartmentId: bigint | null;
    DepartmentName: string | null;
    DepartmentCode: string | null;
    ManagerName: string | null;
    StartDate: Date | null;
    completeness_score: number;
  }[]
>(Prisma.sql`
  SELECT 
    e."Id", e."EmployeeCode", e."FullName", e."FirstName", e."LastName",
    e."Email", e."Phone", e."DateOfBirth", e."Gender", e."Status",
    e."CreatedOn", e."ModifiedOn",
    ep."PositionId", p."Title" as "PositionTitle", p."Code" as "PositionCode",
    ep."DepartmentId", d."Name" as "DepartmentName", d."Code" as "DepartmentCode",
    m."FullName" as "ManagerName",
    ep."StartDate", ep."EndDate", ep."IsProbation",
    CASE 
      WHEN ep."PositionId" IS NOT NULL AND ep."DepartmentId" IS NOT NULL AND ep."StartDate" IS NOT NULL THEN 3
      WHEN ep."PositionId" IS NOT NULL AND ep."DepartmentId" IS NOT NULL THEN 2
      WHEN ep."PositionId" IS NOT NULL OR ep."DepartmentId" IS NOT NULL THEN 1
      ELSE 0
    END as "completeness_score"
  FROM "personnel"."employees" e
  LEFT JOIN "personnel"."employee_position" ep ON e."Id" = ep."EmployeeId" AND ep."Status" = '${STATUS.ACTIVE}'
  LEFT JOIN "personnel"."positions" p ON ep."PositionId" = p."Id" AND p."Status" = '${STATUS.ACTIVE}'
  LEFT JOIN "personnel"."departments" d ON ep."DepartmentId" = d."Id" AND d."Status" = '${STATUS.ACTIVE}'
  LEFT JOIN "personnel"."employees" m ON ep."ManagerId" = m."Id"
  ${Prisma.raw(whereClause)}
  ORDER BY completeness_score ASC, ${Prisma.raw(safeSortBy)} ${Prisma.raw(safeSortDirection)}
  LIMIT ${limit} OFFSET ${offset}
`);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "personnel"."employees" e
    LEFT JOIN "personnel"."employee_position" ep ON e."Id" = ep."EmployeeId" AND ep."Status" = 'ACT'
    LEFT JOIN "personnel"."positions" p ON ep."PositionId" = p."Id" AND p."Status" = 'ACT'
    LEFT JOIN "personnel"."departments" d ON ep."DepartmentId" = d."Id" AND d."Status" = 'ACT'
    ${whereClause}
  `);

  const total = totalRaw?.[0]?.count || 0;

  const transformedEmployees = employeesRaw.map(transformEmployeeWithPositionResponse);

  return {
    pageNum,
    pageSize,
    total,
    data: transformedEmployees,
  };
};

// Tìm vị trí nhân viên trùng lặp (check tồn tại)
export const findExistingEmployeePosition = async (input: CreateEmployeePositionRequest) => {
  return prisma.employee_position.findFirst({
    where: {
      EmployeeId: BigInt(input.employeeId),
      PositionId: input.positionId ? BigInt(input.positionId) : null,
      DepartmentId: input.departmentId ? BigInt(input.departmentId) : null,
      Status: { not: STATUS.DELETED },
    },
  });
};

// Tạo mới vị trí nhân viên
export const createEmployeePositionRecord = async (
  input: CreateEmployeePositionRequest,
  createdBy: string,
  id: string | bigint
) => {
  return prisma.employee_position.create({
    data: {
      Id: BigInt(id),
      EmployeeId: BigInt(input.employeeId),
      PositionId: input.positionId ? BigInt(input.positionId) : null,
      DepartmentId: input.departmentId ? BigInt(input.departmentId) : null,
      ManagerId: input.managerId ? BigInt(input.managerId) : null,
      BuddyId: input.buddyId ? BigInt(input.buddyId) : null,
      ContractId: input.contractId ? BigInt(input.contractId) : null,
      StartDate: new Date(input.startDate),
      EndDate: input.endDate ? new Date(input.endDate) : null,
      IsProbation: input.isProbation ?? false,
      Note: input.note,
      Status: STATUS.ACTIVE,
      CreatedBy: createdBy,
      CreatedOn: new Date(),
    },
  });
};
