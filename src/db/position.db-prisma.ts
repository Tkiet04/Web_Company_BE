import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.config";
import { BaseListRequest } from "../types/request";
import { COLUMN_DB_MAP } from "../utils/excel/excelMapper";
import { BasePosition, GetPositions, Position } from "../types/response/position";
import { transformPositionResponse } from "../extensions/position/transform";
import { PositionRequest } from "../types/request/position";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import { SORT_DIRECTION } from "../constant/sort_direction.constant";

export const findAllPosition = async (req: BaseListRequest) => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    sortBy = DEFAULT_PAGINATION.sortBy, 
    sortDirection = DEFAULT_PAGINATION.sortDirectionDesc,
    status,
  } = req;

  let statusList: string[] | undefined;
  if (status) {
    statusList = status.split(",").map((s) => s.trim());
  }

  const safeSortByKey = sortBy && sortBy.trim() ? sortBy : DEFAULT_PAGINATION.sortBy;
  const safeSortDirection =
    sortDirection?.toLowerCase() === DEFAULT_PAGINATION.sortDirectionAsc ? DEFAULT_PAGINATION.sortDirectionAsc : DEFAULT_PAGINATION.sortDirectionDesc;

  const safeSortBy =
    COLUMN_DB_MAP[safeSortByKey] || safeSortByKey || DEFAULT_PAGINATION.sortBy;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

//   const whereConditions: string[] = [`p."Status" != 'DEL'`];
  const whereConditions: string[] = [`p."Status" != '${STATUS.DELETED}'`];


  if (statusList?.length) {
    const statuses = statusList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`p."Status" IN (${statuses})`);
  } else if (typeof status === "string" && status.trim()) {
    whereConditions.push(`p."Status" = '${status.trim()}'`);
  }

  if (search?.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(p."Code")       LIKE LOWER('${term}') OR
      LOWER(p."Title")      LIKE LOWER('${term}') OR
      LOWER(p."JobPurpose") LIKE LOWER('${term}') OR
      LOWER(p."Skills")     LIKE LOWER('${term}')
    )`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  // Query data
  const positionRaw = await prisma.$queryRaw<GetPositions[]>`
    SELECT 
      p."Id", p."Code", p."Title", p."JobPurpose", p."Skills", p."Status"
    FROM "personnel"."positions" p
    ${Prisma.raw(whereClause)}
    ORDER BY ${Prisma.raw(`p."${safeSortBy}"`)} ${Prisma.raw(safeSortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `;

  // Query total
  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "personnel"."positions" p
    ${whereClause}
  `);

  const total = totalRaw?.[0]?.count || 0;
  const data: GetPositions[] = positionRaw.map(transformPositionResponse);

  return {
    data,
    pageNum,
    pageSize,
    total,
  };
};

export const updatePosition = async (
  id: bigint,
  data: PositionRequest,
  userName: string,
  isRestore: boolean
): Promise<Position> => {
  const baseData: Prisma.positionsUpdateInput = {
    Code: data.Code,
    Title: data.Title,
    JobPurpose: data.JobPurpose,
    JobDescription: data.JobDescription,
    Responsibilities: data.Responsibilities,
    Requirements: data.Requirements,
    Skills: data.Skills,
    Qualifications: data.Qualifications,
    Kpi: data.Kpi,
    WorkingConditions: data.WorkingConditions,
    WorkingType: data.WorkingType,
    SalaryRange: data.SalaryRange,
    WorkLevel: data.WorkLevel,
    SalaryStructureId: BigInt(data.SalaryStructureId),
    Authority: data.Authority,
    Benefits: data.Benefits,
    ManagementLevel: data.ManagementLevel,
    Notes: data.Notes,
    Status: data.Status
  };

  if (isRestore) {
    baseData.CreatedBy = userName;
    baseData.CreatedOn = new Date();
    baseData.ModifiedBy = null;
    baseData.ModifiedOn = null;
  } else {
    baseData.ModifiedBy = userName;
    baseData.ModifiedOn = new Date();
  }

  const updated = await prisma.positions.update({
    where: { Id: id },
    data: baseData,
  });

  return transformPositionResponse(updated);
};

export const addPosition = async (
  id: bigint,
  data: PositionRequest,
  createBy: string
): Promise<Position> => {
  const added = await prisma.positions.create({
    data: {
      Id: id,
      Code: data.Code,
      Title: data.Title,
      JobPurpose: data.JobPurpose,
      JobDescription: data.JobDescription,
      Responsibilities: data.Responsibilities,
      Requirements: data.Requirements,
      Skills: data.Skills,
      Qualifications: data.Qualifications,
      Kpi: data.Kpi,
      WorkingConditions: data.WorkingConditions,
      WorkingType: data.WorkingType,
      SalaryRange: data.SalaryRange,
      WorkLevel: data.WorkLevel,
      SalaryStructureId: BigInt(data.SalaryStructureId),
      Authority: data.Authority,
      Benefits: data.Benefits,
      ManagementLevel: data.ManagementLevel,
      Notes: data.Notes,
      CreatedBy: createBy,
      CreatedOn: new Date(),
      Status: STATUS.ACTIVE,
    },
  });
  return transformPositionResponse(added);
};

export const findByCode = async (code: string) => {
  return await prisma.positions.findUnique({
    where: {
      Code: code,
    },
  });
};

export const findById = async (id: string) => {
  const existing = await prisma.positions.findUnique({
    where: {
      Id: BigInt(id),
      Status: { not: STATUS.DELETED },
    },
  });
  return transformPositionResponse(existing);
};

export const deletePosition = async (id: string, userName: string) => {
  const deleted = await prisma.positions.update({
    where: {
      Id: BigInt(id),
    },
    data: {
      Status: STATUS.DELETED,
      ModifiedBy: userName,
      ModifiedOn: new Date(),
    },
  });
  return transformPositionResponse(deleted);
};

export const getAllBasePosition = async (): Promise<Array<{ id: string; title: string }>> => {
    const positions = await prisma.positions.findMany({
      where: { Status: STATUS.ACTIVE },
      select: {
        Id: true,
        Title: true,
        Code: true,
      },
      orderBy: { Code: SORT_DIRECTION.ASC },
    });
    return positions.map(pos => ({
      id: pos.Id.toString(),
      title: pos.Code + " - " + pos.Title  
    }));
  };