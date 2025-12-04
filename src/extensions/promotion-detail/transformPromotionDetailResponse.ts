import { PromotionDetail } from "../../types/response/promotionDetail";

export const transformPromotionDetailResponse = (
  promotion: any
): PromotionDetail => {
  return {
    Id: promotion.Id?.toString() ?? "",
    ProductName: promotion.ProductName,
    Price: promotion.Price,
    Status: promotion.Status,
    CreatedBy: promotion.CreatedBy,
    CreatedOn: promotion.CreatedOn,
    Note: promotion.Note,
    Quantity: promotion.Quantity,
    Currency: promotion.Currency
  };
};
