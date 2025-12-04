import {BaseResponse, PageResponse } from "./base";
import { Product } from "./product";

export interface Discount {
    id: string;
    name: string;
    discountType: string;
    discountValue: number;
    description: string;
    minQuantity: number;
    validFrom: Date;
    validTo: Date;
    status: string;
    note: string;
    createdBy: string;
    createdOn: Date;
    modifiedBy: string;
    modifiedOn: Date;
    product: Product | null;
    usageCount: number;
}

export interface GetAllDiscountsResponse extends PageResponse<Discount> {}
export interface CreateDiscountResponse extends BaseResponse<Discount> {}
export interface UpdateDiscountResponse extends BaseResponse<Discount> {}
export interface DeleteDiscountResponse extends BaseResponse<null> {}
