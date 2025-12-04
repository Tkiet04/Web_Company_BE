import { BenefitType, STATUS } from "../constant";
import { orderDetailDb, promotionDb } from "../db";
import {
  AuthenticatedRequest,
  BodyRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import {
  CreatePromotionRequest,
  GetPromotionsRequest,
  UpdatePromotionRequest,
} from "../types/request/promotion";
import { BaseResponse } from "../types/response/base";
import {
  CreatePromotionResponse,
  GetAllPromotionsResponse,
  Promotion,
  UpdatePromotionResponse,
} from "../types/response/promotion";
import { AppError } from "../utils/AppError";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";

export const getAllPromotions = async (
  req: QueryRequest<GetPromotionsRequest>
): Promise<GetAllPromotionsResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { data, total } = await promotionDb.getAllPromotions({
    ...filters,
    ...pagination,
  });

  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy danh sách khuyến mãi thành công"
  );
};

export const createPromotion = async (
  req: BodyRequest<CreatePromotionRequest>
): Promise<CreatePromotionResponse> => {
  const data = req.body;
  // Check duplicate name
  const existed = await promotionDb.findPromotionByName(data.Name);
  if (existed && existed.Status !== 'DEL' && existed.Status !== 'DELETE') {
    throw AppError.badRequest('Tên khuyến mãi đã tồn tại!');
  }
  // Validate cross PromotionType & BenefitType
  if (data.PromotionType === 'Discount') {
    if (data.BenefitType !== 'Percentage' && data.BenefitType !== 'FixedAmount') {
      throw AppError.badRequest('BenefitType phải là Percentage hoặc FixedAmount khi PromotionType là Discount');
    }
    if (data.BenefitType === BenefitType.DISCOUNT_PERCENT) {
      if (data.BenefitValue > 50) {
        throw AppError.badRequest("Giá trị giảm giá không được lớn hơn 50%");
      }
      data.BenefitValue = Number(data.BenefitValue.toFixed(2));
    }
  } else if (data.PromotionType === 'Gift') {
    if (data.BenefitType !== 'Gift') {
      throw AppError.badRequest('BenefitType phải là Gift khi PromotionType là Gift');
    }
  }
  data.Status = STATUS.PENDING;
  const createdBy = req.user?.name;
  const createdPromotion = await promotionDb.createPromotion(data, createdBy!);
  if (!createdPromotion) {
    throw AppError.internal("Sự cố phát sinh");
  }
  return ResponseHelper.success(createdPromotion, "Tạo khuyến mãi thành công");
};

export const updatePromotion = async (
  req: AuthenticatedRequest<{ id: string }, UpdatePromotionRequest>
): Promise<UpdatePromotionResponse> => {
  const { id } = req.params;
  const data = req.body;
  const modifiedBy = req.user.name;
  // Check duplicate name (trừ chính promotion đang update)
  const existed = await promotionDb.findPromotionByName(data.Name);
  if (existed && existed.Id.toString() !== id && existed.Status !== 'DEL' && existed.Status !== 'DELETE') {
    throw AppError.badRequest('Tên khuyến mãi đã tồn tại!');
  }

  // Validate cross PromotionType & BenefitType
  if (data.PromotionType === 'Discount') {
    if (data.BenefitType !== 'Percentage' && data.BenefitType !== 'FixedAmount') {
      throw AppError.badRequest('BenefitType phải là Percentage hoặc FixedAmount khi PromotionType là Discount');
    }
    if (data.BenefitType === BenefitType.DISCOUNT_PERCENT) {
      if (data.BenefitValue > 50) {
        throw AppError.badRequest("Giá trị giảm giá không được lớn hơn 50%");
      }
      data.BenefitValue = Number(data.BenefitValue.toFixed(2));
    }
  } else if (data.PromotionType === 'Gift') {
    if (data.BenefitType !== 'Gift') {
      throw AppError.badRequest('BenefitType phải là Gift khi PromotionType là Gift');
    }
  }

  const existingPromotion = await promotionDb.findPromotionById(id);
  if (!existingPromotion) {
    throw AppError.notFound("Không tìm thấy khuyến mãi cần cập nhật!");
  }

  const existingOderDetailUsedPromotion =
    await orderDetailDb.findOrderDetailByPromotionId(id);
  if (existingOderDetailUsedPromotion) {
    throw AppError.conflict("Không thể cập nhật khuyến mãi này!");
  }
  const updated = await promotionDb.updatePromotion(id, data, modifiedBy);
  return ResponseHelper.success(updated, "Cập nhật thành công");
};

export const deletePromotion = async (
  req: ParamsRequest<{ id: string }>
): Promise<BaseResponse<null>> => {
  const { id } = req.params;
  const existingPromotion = await promotionDb.findPromotionById(id);
  if (!existingPromotion) {
    throw AppError.notFound("Không tìm thấy khuyến mãi cần xóa!");
  }

  if (existingPromotion.Status !== STATUS.PENDING) {
    throw AppError.badRequest("Không thể xóa khuyến mãi này!");
  }

  await promotionDb.deletePromotion(id);
  return ResponseHelper.success(null, "Xóa khuyến mãi thành công!");
};

export const changeStatusPromotion = async (
  req: AuthenticatedRequest<{ id: string }, { status: string }>
): Promise<BaseResponse<Promotion>> => {
  const { id } = req.params;
  const { status } = req.body;
  const existingPromotion = await promotionDb.findPromotionById(id);
  if (!existingPromotion) {
    throw AppError.notFound("Không tìm thấy khuyến mãi cần cập nhật!");
  }

  const result = await promotionDb.changeStatus(id, status);
  return ResponseHelper.success(result, "Cập nhật khuyến mãi thành công");
};
