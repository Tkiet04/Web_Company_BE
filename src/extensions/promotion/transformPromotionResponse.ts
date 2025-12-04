import { Promotion } from "../../types/response/promotion";

export const transformPromotionResponse = (promotion: any): Promotion => {
  return {
    Id: promotion.Id?.toString() ?? "",
    Name: promotion.Name,
    PromotionType: promotion.PromotionType,
    BenefitValue: promotion.BenefitValue.toString(),
    BenefitType: promotion.BenefitType,
    SaleChannel: promotion.SaleChannel,
    ValidFrom: promotion.ValidFrom.toString(),
    ValidTo: promotion.ValidTo.toString(),
    Status: promotion.Status,
    CreatedBy: promotion.CreatedBy,
    CreatedOn: promotion.CreatedOn?.toString(),
    RemainingUses: Number(promotion.RemainingUses) ?? 0,
    MaxUsage: Number(promotion.MaxUsage) ?? 0,
    MaxUsagePerCustomer: Number(promotion.MaxUsagePerCustomer) ?? 0,
    Note: promotion.Note,
    Conditions: (() => {
      let cond = promotion.Conditions;
      if (typeof cond === 'string') {
        try {
          cond = JSON.parse(cond);
        } catch {
          return undefined;
        }
      }
      return cond && typeof cond === 'object'
        ? {
            buyQuantity: cond.buyQuantity,
            giftQuantity: cond.giftQuantity,
          }
        : undefined;
    })(),
    Description: promotion.Description,
  };
};
