import { Voucher } from "../../types/response/voucher";

export const transformVoucher = (voucher: any): Voucher => ({
  id: voucher.Id?.toString() ?? "",
  code: voucher.Code ?? "",
  voucherType: voucher.VoucherType ?? "",
  description: voucher.Description ?? "",
  forCustomerId: voucher.ForCustomerId ? voucher.ForCustomerId.map((id: bigint) => Number(id)) : [],
  discountType: voucher.DiscountType ?? "",
  discountValue: voucher.DiscountValue != null ? Number(voucher.DiscountValue) : 0,
  minOrderValue: voucher.MinOrderValue != null ? Number(voucher.MinOrderValue) : 0,
  validFrom: voucher.ValidFrom?.toString() ?? "",
  validTo: voucher.ValidTo?.toString() ?? "",
  status: voucher.Status ?? "",
  maxUsage: voucher.MaxUsage != null ? Number(voucher.MaxUsage) : 0,
  note: voucher.Note ?? "",
  canApplyPromotionId: voucher.CanApplyPromotionId ? voucher.CanApplyPromotionId.map((id: bigint) => Number(id)) : [],
  createdBy: voucher.CreatedBy ?? "",
  createdOn: voucher.CreatedOn?.toString() ?? "",
  modifiedBy: voucher.ModifiedBy ?? "",
  modifiedOn: voucher.ModifiedOn?.toString() ?? null,
});

export const transformVoucherList = (data: any[]): Voucher[] =>
  data.map(transformVoucher);