import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as orderService from "../services/order.service";
import { GetOrderDetailReq } from "../types/request";
import { GetAllOrdersResponse, GetOrderDetailResponse } from "../types/response/order";
import { AuthWithParams } from "../types/request/base";
    
export const getOrdersOfUser = catchAsyncErrorWithCode<GetOrderDetailReq>(
  async (req: GetOrderDetailReq, res: Response<GetAllOrdersResponse>) => {
    const result = await orderService.getOrdersOfUser(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);


export const getOrderDetail = catchAsyncErrorWithCode<GetOrderDetailReq>(
  async (req: AuthWithParams<{id: string}>, res: Response<GetOrderDetailResponse>) => {
    const result = await orderService.getOrderDetail(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);


