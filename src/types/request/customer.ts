import { BaseListRequest } from "./base";

export type ListCustomersRequest = {
  pageNum?: number;
  pageSize?: number;
  search?: string;
  group?: string;
  customerGroup?: string;
  status?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};

export type CreateCustomerRequest = {
  name: string;
  phoneNumber: string;
  customerGroup: string;
  email?: string;
  address?: string;
  taxCode?: string;
  note?: string;
  contactPerson?: string;
  customerType?: string;
  debtLimit?: number;
};

export type UpdateCustomerRequest = Partial<CreateCustomerRequest>;

export interface GetCustomerRankRequest extends BaseListRequest {
    keyword?: string;
}

export type ListCustomersQuery = {
  pageNum?: number;
  pageSize?: number;
  search?: string;
  customerGroup?: string;
  status?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};

export type CreateCustomerBody = {
  name: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  taxCode?: string;
  note?: string;
  contactPerson?: string;
  customerType?: string;
  customerGroup: string;
  debtLimit?: number;
};

export type UpdateCustomerBody = Partial<CreateCustomerBody>;
export interface GetCustomerRankRequest extends BaseListRequest {
    keyword?: string;
}

export interface CustomerRankBody {
  code: string;
  description?: string;
  value?: string;
  valueType?: string;
  sequence?: number;
  displayAs?: string;
  canDelete?: boolean;
  canEdit?: boolean;
}

export type AddCustomerRankRequest = CustomerRankBody;
export type UpdateCustomerRankRequest = CustomerRankBody;

export type GetCustomersByRankRequest = {
  pageNum?: number;
  pageSize?: number;
  search?: string;
  year?: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};
export type CreateCustomerGroupRequest = {
    code: string;
    displayAs?: string;
    description?: string;
    sequence?: number;
}
export type UpdateCustomerGroupRequest = {
    id: string;
    code?: string;
    displayAs?: string;
    description?: string;
    sequence?: number;
}
export interface GetAllCustomerGroupRequest extends BaseListRequest {
}

export interface GetCustomerGroupDetailRequest extends BaseListRequest {
  id: string;
}
