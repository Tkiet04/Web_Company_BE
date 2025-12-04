import { BaseListRequest } from "./base";

export interface GetVouchersRequest extends BaseListRequest {
  validFrom?: string;
  validTo?: string;
}
export interface CreateVoucherRequest {
    code: string;
    voucherType: string;
    description: string;
    discountType?: string;
    forCustomerId: number[];
    discountValue: number;
    minOrderValue: number;
    validFrom: string;
    validTo: string;
    status?: string;
    maxUsage: number;
    note?: string;
    canApplyPromotionId?: number[];
}

export interface UpdateVoucherRequest{
    code?: string;
    voucherType?: string;
    description?: string;
    discountType?: string;
    forProductId?: number;
    forCustomerId?: number[];
    discountValue?: number;
    minOrderValue?: number;
    validFrom?: string;
    validTo?: string;
    status?: string; 
    maxUsage?: number;
    note?: string;
    canApplyPromotionId?: number[];
}