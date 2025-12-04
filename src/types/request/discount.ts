import { BaseListRequest } from "./base";

export interface DiscountsBaseRequest extends BaseListRequest {
    validFrom?: string;
    validTo?: string;
    discountType?: string;
}

export interface CreateDiscountRequest {
    id?: string;
    name: string;
    productId: string;
    description: string;
    discountValue: number;
    discountType: string;
    minQuantity: number;
    note: string;
    validFrom: string;
    validTo?: string;
    createdBy: string;
    createdOn?: string;
}

export interface UpdateDiscountRequest {
    id: string;
    name: string;
    description: string;
    discountValue: number;
    discountType: string;
    minQuantity: number;
    note: string;
    productId: string;
    validFrom: string;
    validTo?: string;
    modifiedBy: string;
    status: string;
}

export interface GetAllDiscountsBaseRequest extends DiscountsBaseRequest {}

