import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as quotationService from "../services/quotation.service";
import { AuthenticatedRequest, ParamsRequest } from "../types/request";

export const createQuotation = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{}, any>, res: Response) => {
    const result = await quotationService.createQuotation(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const getQuotationDetail = catchAsyncErrorWithCode(
  async (req: ParamsRequest<{ id: string }>, res: Response) => {
    const result = await quotationService.getQuotationDetail(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const createQuotationDetail = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{}, any>, res: Response) => {
    const result = await quotationService.createQuotationDetail(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);


