import { discountDb, productDb } from "../db";
import { AuthWithBody, QueryRequest } from "../types/request/base";
import { CreateDiscountRequest, GetAllDiscountsBaseRequest, UpdateDiscountRequest } from "../types/request/discount";
import { CreateDiscountResponse, DeleteDiscountResponse, GetAllDiscountsResponse, UpdateDiscountResponse } from "../types/response/discount";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";

export const getAllDiscounts = async (
    req: QueryRequest<GetAllDiscountsBaseRequest>
  ): Promise<GetAllDiscountsResponse> => {
    const { pagination, filters } = extractListQueryParams(req.query);
  
    const result = await discountDb.findAllDiscounts({
      ...filters,
      ...pagination,
    });
  
    return ResponseHelper.paginated(
      result.data,
      { ...pagination, total: result.total },
      "Discounts retrieved successfully"
    );
  };

export const createDiscount = async (
  req: AuthWithBody<CreateDiscountRequest>
): Promise<CreateDiscountResponse> => {
  const createdBy = req.user.name;
  const discount = await discountDb.createDiscount({
    ...req.body,
    createdBy,
  });

  return ResponseHelper.success(
    discount,
    "Tạo chiết khấu thành công",
    "DISCOUNT_CREATED",
    201
  );
};

export const updateDiscount = async (
  req: AuthWithBody<UpdateDiscountRequest>,
  id: string
): Promise<UpdateDiscountResponse> => {
  const modifiedBy = req.user.name;
  const discount = await discountDb.updateDiscount(id, {
    ...req.body,
    modifiedBy,
  });

  return ResponseHelper.success(
    discount,
    "Cập nhật chiết khấu thành công",
    "DISCOUNT_UPDATED",
  );
};

export const changeDiscountStatus = async (
  req: AuthWithBody<{}>,
  id: string
): Promise<CreateDiscountResponse> => {
  const changedBy = req.user.name;
  
  const discount = await discountDb.changeDiscountStatus(id, changedBy);

  return ResponseHelper.success(
    discount,
    "Thay đổi trạng thái chiết khấu thành công",
    "DISCOUNT_STATUS_CHANGED",
  );
};

export const deleteDiscount = async (
  req: AuthWithBody<{}>,
  id: string
): Promise<DeleteDiscountResponse> => {
  const deletedBy = req.user.name;
  await discountDb.deleteDiscount(id, deletedBy);
  
  return ResponseHelper.success(
    null,
    "Xóa chiết khấu thành công",
    "DISCOUNT_DELETED",
  );
};