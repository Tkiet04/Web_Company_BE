import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as employeePositionService from "../services/employeePosition.service";
import { AuthWithBody, QueryRequest } from "../types/request/base";
import { CreateEmployeePositionRequest, GetAllEmployeesWithPositionsRequest } from "../types/request/employeePosition";
import { CreateEmployeePositionResponse, GetAllEmployeesWithPositionsResponse } from "../types/response/employeePosition";

export const getListEmployeesWithPositions = catchAsyncErrorWithCode(
  async (req: QueryRequest<GetAllEmployeesWithPositionsRequest>,
    res: Response<GetAllEmployeesWithPositionsResponse>) => {
    const result = await employeePositionService.getAllEmployeesWithPositions(req);
    res.status(200).json(result);
  }
);

export const createEmployeePosition = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<CreateEmployeePositionRequest>,
    res: Response<CreateEmployeePositionResponse>
  ) => {
    const result = await employeePositionService.createEmployeePosition(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_EMPLOYEE_POSITION_ERROR"
);
