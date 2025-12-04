import { BaseListRequest } from "./base";

export interface GetAllFunctionsRequest extends BaseListRequest {
  module?: string;
  category?: string;
  pid?: string;
  level?: number;
}

export interface CreateFunctionRequest {
  name: string;
  code: string;
  description?: string | null;
  module?: string;
  category?: string;
  pid?: string;
  level: number;
  status?: string;
  createdBy: string;
}

export type UpdateFunctionRequest = CreateFunctionRequest & { id: string };
