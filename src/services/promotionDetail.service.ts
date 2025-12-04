import { Decimal } from "@prisma/client/runtime/library";
import { PROMOTION_TYPES, STATUS } from "../constant";
import { productDb, promotionDb, promotionDetailDb } from "../db";
import { BodyRequest, ParamsRequest, QueryRequest } from "../types/request";
import {
  GetPromotionDetailRequest,
  PromotionDetailBody,
} from "../types/request/promotionDetail";

import { BaseResponse } from "../types/response/base";
import {
  CreatePromotionDetaliResponse,
  GetPromotionDetailResponse,
} from "../types/response/promotionDetail";

import { AppError } from "../utils/AppError";
import { generateId } from "../utils/id.generator";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";

export const getPromotionDetail = async (
  req: QueryRequest<GetPromotionDetailRequest>
): Promise<GetPromotionDetailResponse> => {
  const { pagination } = extractListQueryParams(req.query);
  const id = req.query.id;

  const promotion = await promotionDb.findPromotionById(id!);

  if (!promotion) {
    throw AppError.notFound("Không tìm thấy khuyến mãi!");
  }

  const { data, total } = await promotionDetailDb.getPromotionDetail({
    ...pagination,
    id: promotion.Id.toString(),
  });
  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy danh sách khuyến mãi thành công"
  );
};

export const deletePromotionDetail = async (
  req: ParamsRequest<{ id: string }>
): Promise<BaseResponse<null>> => {
  const { id } = req.params;
  const modifiedBy = req.user?.name;

  const existing = await promotionDetailDb.findPromotionDetailById(id);
  if (!existing) {
    throw AppError.notFound("Không tìm thấy sản phẩm áp dụng cần xóa!");
  }

  await promotionDetailDb.detelePromotionDetail(id, modifiedBy!);
  return ResponseHelper.success(null, "Xóa thành công!");
};

export const addPromotionDetail = async (
  req: BodyRequest<PromotionDetailBody>
): Promise<CreatePromotionDetaliResponse> => {
  const data = req.body;
  const createdBy = req.user?.name;

  const existingProduct = await productDb.findProductById(data.ProductId!);
  if (!existingProduct) {
    throw AppError.notFound("Không tìm thấy sản phẩm bạn chọn!");
  }

  data.IsProduct = existingProduct.productType === "SERVICE" ? false : true;

  const existingPromotion = await promotionDb.findPromotionById(
    data.PromotionId!
  );
  if (!existingPromotion) {
    throw AppError.notFound("Không tìm thấy chương trình khuyến mãi!");
  }

  const existingPromotionDetail = await promotionDetailDb.findPromotionDetail(
    data.ProductId!,
    data.PromotionId!
  );

  if (
    existingPromotionDetail &&
    existingPromotionDetail.Status === STATUS.DELETED
  ) {
    const restored = await promotionDetailDb.updatePromotionDetail(
      existingPromotionDetail.Id,
      data,
      createdBy!
    );
    if (!restored) {
      return ResponseHelper.error(
        "Không thể thêm sản phẩm vào khuyến mãi, vui lòng thử lại!"
      );
    }
    return ResponseHelper.success(
      restored,
      "Thêm sản phẩm vào khuyến mãi thành công!"
    );
  }

  if (existingPromotion.PromotionType === PROMOTION_TYPES.DISCOUNT.toLocaleLowerCase()) {
    const allDetails = await promotionDetailDb.findAllByPromotionId(
      data.PromotionId!
    );
    const activeDetails = allDetails.filter(
      (pd) =>
        pd.Status !== STATUS.DELETED && pd.ProductId === BigInt(data.ProductId!)
    );

    if (activeDetails.length > 0) {
      throw AppError.conflict(
        "Khuyến mãi dạng giảm giá chỉ được áp dụng cho một sản phẩm duy nhất!"
      );
    }
  }

  if (existingPromotion.PromotionType === PROMOTION_TYPES.BUYXGETY.toLocaleLowerCase()) {
    const allDetails = await promotionDetailDb.findAllByPromotionId(
      data.PromotionId!
    );
    const activeDetails = allDetails.filter(
      (pd) =>
        pd.Status !== STATUS.DELETED && pd.ProductId === BigInt(data.ProductId!)
    );

    if (activeDetails.length >= 2) {
      throw AppError.conflict(
        "Khuyến mãi Mua X Tặng Y chỉ được phép áp dụng tối đa 2 sản phẩm (1 sản phẩm tính giá và 1 sản phẩm tặng kèm)!"
      );
    }

    const hasPriced = activeDetails.some(
      (pd) => pd.Price !== null && new Decimal(pd.Price).toNumber() > 0
    );

    if (hasPriced && data.Price !== 0) {
      throw AppError.conflict(
        "Đã có sản phẩm tính giá trong khuyến mãi Mua X Tặng Y, sản phẩm này phải là sản phẩm tặng kèm (giá = 0)!"
      );
    }

    const hasFree = activeDetails.some((pd) => pd.Price !== null && new Decimal(pd.Price).toNumber() === 0);

    if (hasFree && data.Price === 0) {
      throw AppError.conflict(
        "Đã có sản phẩm tặng kèm trong khuyến mãi Mua X Tặng Y, sản phẩm này phải là sản phẩm tính giá!"
      );
    }
  }
  const id = generateId();
  const created = await promotionDetailDb.createPromotionDetail(
    id,
    data,
    createdBy!
  );

  return ResponseHelper.success(created, "Thêm mới thành công!");
};
