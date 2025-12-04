import { ResponseHelper } from "../utils/response";
import { AppError } from "../utils/AppError";
import { AuthenticatedRequest, ParamsRequest } from "../types/request";
import { quotationDb } from "../db";

type CreateQuotationBody = {
  customerId: string;
  quotationDate: string; // dd/mm/yyyy or ISO
  channel: string;
  shopId: string;
  freight?: number;
  note?: string;
  discountId?: string;
  currency?: string; // default VND
};

export const createQuotation = async (
  req: AuthenticatedRequest<{}, CreateQuotationBody>
) => {
  const { customerId, quotationDate, channel, shopId } = req.body;
  if (!customerId || !quotationDate || !channel || !shopId) {
    throw AppError.validation("Thiếu thông tin bắt buộc (*)");
  }
  // Accept dd/mm/yyyy or ISO
  let qDate: Date;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(quotationDate)) {
    const [d, m, y] = quotationDate.split("/").map((v) => parseInt(v, 10));
    qDate = new Date(y, m - 1, d);
  } else {
    const d = new Date(quotationDate);
    if (isNaN(d.getTime())) throw AppError.validation("Ngày báo giá không hợp lệ");
    qDate = d;
  }

  const created = await quotationDb.createQuotation({
    customerId,
    quotationDate: qDate,
    channel,
    shopId,
    freight: req.body.freight,
    note: req.body.note,
    discountId: req.body.discountId,
    currency: req.body.currency,
    createdBy: req.user.name,
  });

  return ResponseHelper.success(created, "Tạo báo giá thành công", "QUOTATION_CREATED", 201);
};

export const getQuotationDetail = async (
  req: ParamsRequest<{ id: string }>
) => {
  const { id } = req.params;
  const quotation = await quotationDb.findQuotationById(id);
  if (!quotation) throw AppError.notFound("Không tìm thấy báo giá");
  const details = await quotationDb.findQuotationDetails(id);
  return ResponseHelper.success({ quotation, details }, "Fetched quotation detail successfully");
};

type CreateQuotationDetailBody = {
  quotationId: string;
  productId: string;
  quantity: number;
  priceBT: number;
  discountType: string; // Voucher | Promotion
  discountId: string;
  taxPercent: number; // 0..100
  note?: string;
};

export const createQuotationDetail = async (
  req: AuthenticatedRequest<{}, CreateQuotationDetailBody>
) => {
  const { quotationId, productId, quantity, priceBT, discountType, discountId, taxPercent } = req.body;
  if (!quotationId || !productId || !quantity || !discountId || taxPercent === undefined) {
    throw AppError.validation("Thiếu thông tin bắt buộc (*)");
  }
  if (quantity < 1) throw AppError.validation("Số lượng tối thiểu là 1");
  if (taxPercent < 0) throw AppError.validation("Thuế không hợp lệ");

  const created = await quotationDb.createQuotationDetail({
    quotationId,
    productId,
    quantity,
    priceBT,
    discountType,
    discountId,
    taxPercent,
    note: req.body.note,
    createdBy: req.user.name,
  });
  return ResponseHelper.success(created, "Thêm chi tiết báo giá thành công", "QUOTATION_DETAIL_CREATED", 201);
};


