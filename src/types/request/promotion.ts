import { BaseListRequest } from "./base";

export interface GetPromotionsRequest extends BaseListRequest {
  applyDate?: string;
  saleChannel?: string;
  promotionType?: string;
}

export interface CreatePromotionRequest {
  Name: string;
  Description?: string;
  PromotionType: string;
  BenefitType: string;
  BenefitValue: number;
  SaleChannel: string;
  Conditions: string;
  ValidFrom: string;
  ValidTo: string;
  MaxUsage: number;
  MaxUsagePerCustomer: number;
  Note?: string;
  Status?: string;
}
export type UpdatePromotionRequest = CreatePromotionRequest;
