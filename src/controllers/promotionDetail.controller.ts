import { BodyRequest, ParamsRequest, QueryRequest } from "../types/request";
import {
  GetPromotionDetailRequest,
  PromotionDetailBody,
} from "../types/request/promotionDetail";
import {
  CreatePromotionDetaliResponse,
  GetPromotionDetailResponse,
} from "../types/response/promotionDetail";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { Response } from "express";
import * as promotionDetailService from "../services/promotionDetail.service";
import { BaseResponse } from "../types/response/base";

export const getPromotionDetail = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetPromotionDetailRequest>,
    res: Response<GetPromotionDetailResponse>
  ) => {
    const result = await promotionDetailService.getPromotionDetail(req);
    res.status(result.statusCode).json(result);
  },
  "GET_PROMOTION_DETAIL_ERROR"
);

export const deletePromotionDetail = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ id: string }>,
    res: Response<BaseResponse<null>>
  ) => {
    const result = await promotionDetailService.deletePromotionDetail(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_PROMOTION_DETAIL_ERROR"
);

export const createPromotionDetail = catchAsyncErrorWithCode(
  async (
    req: BodyRequest<PromotionDetailBody>,
    res: Response<CreatePromotionDetaliResponse>
  ) => {
    const result = await promotionDetailService.addPromotionDetail(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_PROMOTION_DETAIL_ERROR"
);
