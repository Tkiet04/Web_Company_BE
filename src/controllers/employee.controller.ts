import { Response } from "express";
import * as employeeService from "../services/employee.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import {
  BaseListRequest,
  ParamsRequest,
  QueryRequest,
  AuthWithBody,
  AuthWithParams,
} from "../types/request/base";
import {
  GetAllEmployeesResponse,
  GetEmployeeByIdResponse,
  CreateEmployeeResponse,
  UpdateEmployeeResponse,
  DeleteEmployeeResponse,
  GetAllBaseEmployeeResponse,
} from "../types/response/employee";
import { BaseResponse } from "../types/response/base";
import { CreateEmployeeRequest, UpdateEmployeeRequest } from "../types/request/employee";

export const getAllEmployees = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<BaseListRequest>,
    res: Response<GetAllEmployeesResponse>
  ) => {
    const result = await employeeService.getAllEmployees(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const searchEmployees = catchAsyncErrorWithCode(
  async (req: QueryRequest<{ search?: string }>, res: Response<GetAllBaseEmployeeResponse>) => {
    const { search } = req.query;
    let result;
    if (!search || typeof search !== "string") {
      result = await employeeService.getAllBaseEmployees();
    } else {
      result = await employeeService.searchEmployees(search);
    }
    res.status(result.statusCode).json(result);
  },
  "SEARCH_ERROR"
);

export const getEmployeeById = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ id: string }>,
    res: Response<GetEmployeeByIdResponse>
  ) => {
    const result = await employeeService.getEmployeeById(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const createEmployee = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<CreateEmployeeRequest>,
    res: Response<CreateEmployeeResponse>
  ) => {
    const result = await employeeService.createEmployee(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateEmployee = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }> & AuthWithBody<UpdateEmployeeRequest>,
    res: Response<UpdateEmployeeResponse>
  ) => {
    const result = await employeeService.updateEmployee(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const deleteEmployee = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<DeleteEmployeeResponse>
  ) => {
    const result = await employeeService.deleteEmployee(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);

export const getLinkedEmployeeUserIds = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<{}>,
    res: Response<BaseResponse<string[]>>
  ) => {
    const result = await employeeService.getLinkedEmployeeUserIds();
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);
