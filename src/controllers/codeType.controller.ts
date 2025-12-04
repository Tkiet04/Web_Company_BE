import { Response } from "express";
import * as codeTypeService from "../services/codeType.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import {
  AuthenticatedRequest,
  BaseListRequest,
  QueryRequest,
} from "../types/request/base";
import { GetAllCodeTypesRequest } from "../types/request/codeType";
import {
  GetAllCodeTypesResponse,
  GetAllGroupedResponse,
} from "../types/response/codeType";

export const getCodeTypeByGroup = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<BaseListRequest>,
    res: Response<GetAllCodeTypesResponse>
  ) => {
    const result = await codeTypeService.getCodeTypeByGroup(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getCodeTypes = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetAllCodeTypesRequest>,
    res: Response<GetAllCodeTypesResponse>
  ) => {
    const result = await codeTypeService.getCodeTypes(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getAllGroup = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest, res: Response<GetAllGroupedResponse>) => {
    const result = await codeTypeService.getAllGroup();
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);
