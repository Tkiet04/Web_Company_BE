import { BaseResponse, PageResponse } from "./base";

export interface PromotionDetailRaw {
  Id: bigint;
  PromotionId?: bigint;
  ProductId?: bigint;
  Quantity?: number;
  Price?: number;
  VouncherType?: string;
  IsProduct?: boolean;
  Note?: string;
  Status?: string;
  CreatedOn?: Date;
  CreatedBy?: string;
  ModifiedOn?: Date;
  ModifiedBy?: string;
}

export interface PromotionDetail {
  Id: string;
  ProductName: string;
  Price: number;
  Status: string;
  CreatedBy: string;
  CreatedOn: string;
  Note?: string;
  Quantity?: string;
  Currency?: string;
}

export type GetPromotionDetailResponse = PageResponse<PromotionDetail>;
export type CreatePromotionDetaliResponse =
  BaseResponse<PromotionDetail | null>;
