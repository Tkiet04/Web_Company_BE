import { BaseListRequest } from "./base";

export interface GetPromotionDetailRequest extends BaseListRequest {
  id?: string;
}

export interface PromotionDetailBody {
  PromotionId?: string;
  ProductId?: string;
  Quantity?: number;
  Price?: number;
  Note?: string;
  IsProduct?: boolean;
  Currency?: string;
}
