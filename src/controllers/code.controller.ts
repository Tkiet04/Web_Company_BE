import { Response } from "express";
import * as codeService from "../services/code.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import {
  CreateCodeRequest,
  GetAllCodesRequest,
  GetCodesByTypeRequest,
  UpdateCodeRequest,
} from "../types/request/code";
import {
  AuthenticatedRequest,
  AuthWithBody,
  AuthWithParams,
  QueryRequest,
} from "../types/request/base";
import {
  CreateCodeResponse,
  DeleteCodeResponse,
  GetAllCodesResponse,
  GetCodeByIdResponse,
  GetCodesByTypeResponse,
  UpdateCodeResponse,
} from "../types/response/code";

export const getCodesByType = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetCodesByTypeRequest>,
    res: Response<GetCodesByTypeResponse>
  ) => {
    const result = await codeService.getCodesByType(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getAllCodes = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetAllCodesRequest>,
    res: Response<GetAllCodesResponse>
  ) => {
    const result = await codeService.getAllCodes(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getCodeById = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<GetCodeByIdResponse>
  ) => {
    const result = await codeService.getCodeById(req);
    res.status(result.statusCode).json(result);
  },
  "NOT_FOUND"
);

export const createCode = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<CreateCodeRequest>,
    res: Response<CreateCodeResponse>
  ) => {
    const result = await codeService.createCode(req);
    res.status(result.statusCode).json(result);
  },
  "CREATED_ERROR"
);

export const updateCode = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, UpdateCodeRequest>,
    res: Response<UpdateCodeResponse>
  ) => {
    const result = await codeService.updateCode(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const deleteCode = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<DeleteCodeResponse>
  ) => {
    const result = await codeService.deleteCode(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);
