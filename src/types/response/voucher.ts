import { PageResponse, BaseResponse } from "./base";

export interface Voucher{
    id: string;
    code: string;
    voucherType: string;
    description: string;
    forCustomerId: number[];
    discountType: string;
    discountValue: number;
    minOrderValue: number;
    validFrom: string;
    validTo: string;
    status: string;
    maxUsage?: number;
    note?: string;
    canApplyPromotionId: number[];
    createdOn: string;
    createdBy: string;
    modifiedOn: string | null;
    modifiedBy: string;
}

export type GetAllVouchersResponse = PageResponse<Voucher>;
export type CreateVoucherResponse = BaseResponse<Voucher>;
export type UpdateVoucherResponse = BaseResponse<Voucher>;
export type DeleteVoucherResponse = BaseResponse<null>;