import { BaseListRequest } from "./base";

export interface CreateCategoryRequest {
  name: string;
  categoryCode: string;
  pid?: string;
  description?: string;
  note?: string;
}

export interface GetCategoriesRequest {
  startDate?: string;
  endDate?: string;
  status?: string;
  level?: number;
}

export interface GetAllCategoriesRequest extends BaseListRequest {
  level?: number;
  startDate?: string;
  endDate?: string;
}

export interface UpdateCategoryRequest extends CreateCategoryRequest {
  status?: string;
}
