import { BaseResponse, PageResponse } from "./base";
import { CreateCodeResponse, UpdateCodeResponse } from "./code";
import { Code } from "./code";

export type CustomerListItem = {
    Id: string;
    Name: string | null;
    CustomerGroup: string | null;
    PhoneNumber: string | null;
    Email: string | null;
    CreatedOn: Date | null;
};

export type GetCustomersResponse = PageResponse<CustomerListItem>;

export type CustomerDetailResponse = BaseResponse<{
    customer: any;
    orders: any[];
    quotations: any[];
    vatList: any[];
}>;

export interface CustomerRank {
    Id: string;
    Code: string;
    Quantity?: string;
    Description?: string;
    Value?: string | null;
    ValueType?: string | null;
    Title: string;
    CreateOn: Date;
}

export type GetCustomerRankResponse = PageResponse<CustomerRank>;
export type CreateCustomerRankResponse = CreateCodeResponse;
export type UpdateCustomerRankResponse = UpdateCodeResponse;

export type CustomerByRankItem = {
    id: string;
    customerId: string;
    customerName: string | null;
    year: number | null;
    totalPoints: number | null;
    rank: string | null;
    lastUpdated: Date | null;
    note: string | null;
    status: string | null;
};

export type CustomerRankInfo = {
    id: string;
    code: string;
    description: string | null;
    value: string | null;
    valueType: string | null;
    displayAs: string | null;
    status: string | null;
};

export type GetCustomerRankDetailResponse = BaseResponse<{
    data: CustomerByRankItem[];
    pagination: {
        pageNum: number;
        pageSize: number;
        total: number;
    };
    rankInfo: CustomerRankInfo;
}>;
export type CustomerGroupItem = {
  id: string;
  code: string;
  displayAs: string | null;
  description: string | null;
  TotalCustomer: number;
};

export type CustomerGroupCustomerItem = {
  name: string | null;
  phone: string | null;
  email: string | null;
};

export type GetCustomerGroupDetailResponse = PageResponse<CustomerGroupCustomerItem> & {
  displayAs: string | null;
};

export type GetAllCustomerGroupResponse = PageResponse<CustomerGroupItem>;
export type CreateCustomerGroupResponse = BaseResponse<Code>;
export type UpdateCustomerGroupResponse = BaseResponse<Code>;
export type DeleteCustomerGroupResponse = BaseResponse<null>;

