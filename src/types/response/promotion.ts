import { BaseResponse, PageResponse } from "./base";

export interface PromotionBase {
  Id: string;
}
export interface PromotionCondition {

  buyQuantity: number;

  giftQuantity: number;
}

export interface Promotion extends PromotionBase {
  Name: string;
  PromotionType: string;
  BenefitValue: string;
  BenefitType: string;
  SaleChannel: string;
  ValidFrom: string;
  ValidTo: string | null;
  Status: string;
  CreatedBy: string;
  CreatedOn: string;
  RemainingUses?: number;
  MaxUsage?: number;
  MaxUsagePerCustomer?: number;
  Note?: string;
  Conditions?: PromotionCondition;
  Description?: string;
}

export type GetAllPromotionsResponse = PageResponse<Promotion>;
export type CreatePromotionResponse = BaseResponse<Promotion>;
export type UpdatePromotionResponse = BaseResponse<Promotion>;

