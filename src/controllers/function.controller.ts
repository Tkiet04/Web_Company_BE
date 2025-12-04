import { Response } from "express";
import * as functionService from "../services/function.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import {
  CreateFunctionRequest,
  GetAllFunctionsRequest,
  UpdateFunctionRequest,
} from "../types/request/function";
import {
  AuthenticatedRequest,
  AuthWithBody,
  AuthWithParams,
  QueryRequest,
} from "../types/request/base";
import {
  CreateFunctionResponse,
  DeleteFunctionResponse,
  GetAllFunctionsResponse,
  GetFunctionByIdResponse,
  UpdateFunctionResponse,
} from "../types/response";

export const getAllFunctions = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetAllFunctionsRequest>,
    res: Response<GetAllFunctionsResponse>
  ) => {
    const result = await functionService.getAllFunctions(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getFunctionById = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<GetFunctionByIdResponse>
  ) => {
    const result = await functionService.getFunctionById(req);
    res.status(result.statusCode).json(result);
  },
  "NOT_FOUND"
);

export const createFunction = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<CreateFunctionRequest>,
    res: Response<CreateFunctionResponse>
  ) => {
    const result = await functionService.createFunction(req);
    res.status(result.statusCode).json(result);
  },
  "CREATED_ERROR"
);

export const updateFunction = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, UpdateFunctionRequest>,
    res: Response<UpdateFunctionResponse>
  ) => {
    const result = await functionService.updateFunction(req);

    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);
