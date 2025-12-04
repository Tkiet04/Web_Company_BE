import { PageResponse, BaseResponse } from "./base";

export interface Function {
  id: string;
  name?: string | null;
  code: string;
  description?: string | null;
  module: string | null;
  category?: string | null;
  pid?: string | null;
  level: number | null;
  status?: string | null;
  createdOn?: Date | null;
  createdBy?: string | null;
  modifiedOn?: Date | null;
  modifiedBy?: string | null;
}

export interface FunctionWithMenu {
  id: string;
  name: string | null;
  pid: string | null;
  friendlylink: string | null;
  level: number | null;
  status: string;
}

export type GetAllFunctionsResponse = PageResponse<Function>;
export type GetFunctionByIdResponse = BaseResponse<Function>;
export type CreateFunctionResponse = BaseResponse<Function>;
export type UpdateFunctionResponse = BaseResponse<Function | null>;
export type DeleteFunctionResponse = BaseResponse<null>;
