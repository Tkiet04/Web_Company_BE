import {
  AuthenticatedRequest,
  BodyRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import {
  CreatePromotionResponse,
  GetAllPromotionsResponse,
  Promotion,
  UpdatePromotionResponse,
} from "../types/response/promotion";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { Response } from "express";
import * as promotionService from "../services/promotion.service";
import {
  CreatePromotionRequest,
  GetPromotionsRequest,
  UpdatePromotionRequest,
} from "../types/request/promotion";
import { BaseResponse } from "../types/response/base";

export const getAllPromotions = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetPromotionsRequest>,
    res: Response<GetAllPromotionsResponse>
  ) => {
    const result = await promotionService.getAllPromotions(req);
    res.status(result.statusCode).json(result);
  },
  "GET_PROMOTION_ERROR"
);

export const createPromotion = catchAsyncErrorWithCode(
  async (
    req: BodyRequest<CreatePromotionRequest>,
    res: Response<CreatePromotionResponse>
  ) => {
    const result = await promotionService.createPromotion(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_PROMOTION_ERROR"
);

export const updatePromotion = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, UpdatePromotionRequest>,
    res: Response<UpdatePromotionResponse>
  ) => {
    const result = await promotionService.updatePromotion(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_PROMOTION_ERROR"
);

export const deletePromotion = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ id: string }>,
    res: Response<BaseResponse<null>>
  ) => {
    const result = await promotionService.deletePromotion(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_PROMOTION_ERROR"
);

export const changeStatus = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, { status: string }>,
    res: Response<BaseResponse<Promotion>>
  ) => {
    const result = await promotionService.changeStatusPromotion(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_STATUS_PROMOTION_ERROR"
);
