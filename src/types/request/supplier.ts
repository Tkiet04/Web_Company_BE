import { BaseListRequest } from "./base";

export interface GetSupplierGroupRes extends BaseListRequest {
  keyword?: string;
}

export interface SupplierGroupBody {
  Code: string;
  Description: string;
  DisplayAs: string;
  CodeTypeId: string;
}

export type AddSupplierGroupRequest = SupplierGroupBody;
export type UpdateSupplierGroupRequest = SupplierGroupBody;



