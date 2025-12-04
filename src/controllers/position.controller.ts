import {
  AuthenticatedRequest,
  BaseListRequest,
  BodyRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as positionService from "../services/position.service";
import {
  AddPositionResponse,
  GetPositionsResponse,
  Position,
  UpdatePositionResponse,
} from "../types/response/position";
import { Response } from "express";
import { PositionRequest } from "../types/request/position";
import { BaseResponse } from "../types/response/base";

export const getPositions = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<BaseListRequest>,
    res: Response<GetPositionsResponse>
  ) => {
    const result = await positionService.getPositions(req);
    res.status(result.statusCode).json(result);
  },
  "GET_POSITIONS_ERROR"
);

export const getPosition = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{id: string}>,
    res: Response<BaseResponse<Position>>
  ) => {
    const result = await positionService.getPosition(req);
    res.status(result.statusCode).json(result);
  },
  "GET_POSITIONS_ERROR"
);

export const addPosition = catchAsyncErrorWithCode(
  async (
    req: BodyRequest<PositionRequest>,
    res: Response<AddPositionResponse>
  ) => {
    const result = await positionService.addPosition(req);
    res.status(result.statusCode).json(result);
  },
  "ADD_POSITION_ERROR"
);

export const updatePosition = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, PositionRequest>,
    res: Response<UpdatePositionResponse>
  ) => {
    const result = await positionService.updatePosition(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_POSITION_ERROR"
);

export const deletePosition = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ id: string }>,
    res: Response<BaseResponse<Position>>
  ) => {
    const result = await positionService.deletePosition(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_POSITION_ERROR"
);

export const getAllBasePositions = catchAsyncErrorWithCode(
  async (
    _req,
    res: Response<
      import("../types/response/base").BaseResponse<Array<{ id: string; title: string }>>
    >
  ) => {
    const result = await positionService.getAllBasePositions();
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);