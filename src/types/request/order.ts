import { CodeStatus } from "../../constant/excel.constant";
import { AuthenticatedRequest, BaseListRequest } from "./base";
import { ParsedQs } from "qs";

export interface PaginationRequest {
  pageNum?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  search?: string;
  filters?: Record<string, unknown>;
  status?: CodeStatus;
  searchBy?: string;
  fromDate?: string;
  toDate?: string;
}

export type GetOrderDetailReq = AuthenticatedRequest<
  { id: string },
  any,
  Partial<PaginationRequest> & ParsedQs
>;
