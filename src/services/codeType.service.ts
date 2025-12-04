import { ResponseHelper } from "../utils/response";
import { extractListQueryParams } from "../utils/parser";
import { QueryRequest } from "../types/request";
import {
  CodeType,
  GetAllCodeTypesResponse,
  GetAllGroupedResponse,
} from "../types/response/codeType";
import { GetAllCodeTypesRequest } from "../types/request/codeType";
import prisma from "../config/prisma.config";
import { codeTypeDb } from "../db";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import { normalizeStatus } from "../utils/status";

export const getCodeTypeByGroup = async (
  req: QueryRequest<GetAllCodeTypesRequest>
): Promise<GetAllCodeTypesResponse> => {
  const { pagination } = extractListQueryParams<GetAllCodeTypesRequest>(
    req.query
  );
  const group = req.query.group as string;
  const search = req.query.search as string | undefined;
  const status = req.query.status as string | undefined;

  if (!group || typeof group !== "string") {
    return {
      ...ResponseHelper.paginated<CodeType>(
        [],
        {
          ...pagination,
          total: 0,
        },
        "Thiếu tham số tìm kiếm"
      ),
      code: "MISSING_PARAM",
      statusCode: 400,
    };
  }
  const { data, total } = await codeTypeDb.getCodeTypesByGroup(
    group,
    pagination.pageNum ?? 1,
    pagination.pageSize ?? 10,
    search,
    normalizeStatus(status)
  );

  return ResponseHelper.paginated<CodeType>(
    data,
    {
      pageNum: pagination.pageNum ?? 1,
      pageSize: pagination.pageSize ?? 10,
      total,
    },
    "Lấy danh sách code type theo nhóm thành công"
  );
};

export const getCodeTypes = async (
  req: QueryRequest<GetAllCodeTypesRequest>
): Promise<GetAllCodeTypesResponse> => {
  const { pagination, filters } =
    extractListQueryParams<GetAllCodeTypesRequest>(req.query);
  const where: any = { Status: { not: STATUS.DELETED } };

  if (filters.group) {
    where.Group = filters.group;
  }

  const [rawData, total] = await Promise.all([
    prisma.code_type.findMany({
      where,
      skip: (pagination.pageNum - 1) * pagination.pageSize,
      take: pagination.pageSize,
      orderBy: { CreatedOn:  DEFAULT_PAGINATION.sortDirectionDesc},
    }),
    prisma.code_type.count({ where }),
  ]);

  const data: CodeType[] = rawData.map((item) => ({
    Id: item.Id.toString(),
    Name: item.Name || undefined,
    Description: item.Description || undefined,
    Status: item.Status || undefined,
    Group: item.Group || undefined,
    Note: item.Note || undefined,
    CeatedOn: item.CreatedOn || undefined,
    CreatedBy: item.CreatedBy || undefined,
    CanDelete: item.CanDelete || false,
    CanEdit: item.CanEdit || false,
  }));

  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy danh sách code type thành công"
  );
};

export const getAllGroup = async (): Promise<GetAllGroupedResponse> => {
  const groups = await codeTypeDb.getAllGroups();
  const formattedGroups = groups.map((item) => ({
    GroupName: item.Group || "UNGROUPED",
  }));

  return ResponseHelper.success(
    formattedGroups,
    "Lấy danh sách nhóm code type thành công"
  );
};
