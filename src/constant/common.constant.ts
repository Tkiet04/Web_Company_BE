import { sensitiveHeaders } from "http2";

export const DEFAULT_PAGINATION = {
  pageNum: 1,
  pageSize: 10,
  sortBy: "CreatedOn" as const,
  sortDirection: "desc",
  sortDirectionAsc: "asc" as const,
  sortDirectionDesc: "desc" as const,
};

export const QUERY_CONSTANTS = {
  insensitive: "insensitive" as const,
};

export const DATA_TYPE = {
  STRING: "string",
  NUMBER: "number",
  BOOLEAN: "boolean",
  DATE: "date",
  ARRAY: "array",
  OBJECT: "object",
  NULL: "null",
  UNDEFINED: "undefined",
};

export const CREATED_BY = {
  SYSTEM: "system",
};

export const PROMOTION_TYPES = {
  DISCOUNT: "DISCOUNT",
  BUYXGETY: "BUYXGETY",
};
