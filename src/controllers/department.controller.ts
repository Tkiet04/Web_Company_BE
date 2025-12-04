import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as departmentService from "../services/department.service";
import { 
  GetAllDepartmentResponse, 
  GetAllBaseDepartmentResponse,
  GetDepartmentByIdResponse,
  CreateDepartmentResponse,
  UpdateDepartmentResponse,
  DeleteDepartmentResponse
} from "../types/response/department";
import { AuthWithBody, AuthWithParams, AuthenticatedRequest } from "../types/request";

export const getAllDepartments = catchAsyncErrorWithCode(
  async (req, res: Response<GetAllDepartmentResponse>) => {
    const result = await departmentService.getAllDepartments(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getAllBaseDepartments = catchAsyncErrorWithCode(
  async (_req, res: Response<GetAllBaseDepartmentResponse>) => {
    const result = await departmentService.getAllBaseDepartments();
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getDepartmentById = catchAsyncErrorWithCode(
  async (req: AuthWithParams<{ id: string }>, res: Response<GetDepartmentByIdResponse>) => {
    const result = await departmentService.getDepartmentById(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const createDepartment = catchAsyncErrorWithCode(
  async (req: AuthWithBody<any>, res: Response<CreateDepartmentResponse>) => {
    const result = await departmentService.createDepartment(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateDepartment = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{ id: string }, any>, res: Response<UpdateDepartmentResponse>) => {
    const result = await departmentService.updateDepartment(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const deleteDepartment = catchAsyncErrorWithCode(
  async (req: AuthWithParams<{ id: string }>, res: Response<DeleteDepartmentResponse>) => {
    const result = await departmentService.deleteDepartment(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);