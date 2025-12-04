import { PageResponse } from "./base";
import { CreateCodeResponse, UpdateCodeResponse } from "./code";

export interface SupplierGroup {
  Id: string;
  Code: string;
  Quantity?: string;
  Description?: string;
  Title: string;
  CreateOn: string;
}


export type GetSupplierGroupResponse = PageResponse<SupplierGroup>;
export type CreateSupplierGroupResponse = CreateCodeResponse;
export type UpdateSuppplierGroupResponse = UpdateCodeResponse;
