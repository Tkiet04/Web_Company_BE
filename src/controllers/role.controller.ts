import { Response } from "express";
import * as roleService from "../services/role.service";
import * as roleFunctionService from "../services/roleFunction.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import {
  QueryRequest,
  AuthWithParams,
  AuthWithBody,
  CreateRoleRequest,
  GetAllRolesRequest,
  UpdateRoleRequest,
  AuthenticatedRequest,
  ParamsRequest,
  AssignFunctionToRoleRequest,
  UpdateRoleFunctionRequest,
} from "../types/request";
import {
  GetAllRolesResponse,
  GetRoleByIdResponse,
  CreateRoleResponse,
  UpdateRoleResponse,
  DeleteRoleResponse,
  AssignFunctionResponse,
  DeleteRoleFunctionResponse,
  GetAvailableFunctionsForRoleResponse,
  GetFunctionsByRoleResponse,
  GetFunctionsByUserResponse,
  UpdateRoleFunctionResponse,
  GetRoleFunctionsByRoleAndLevelResponse,
} from "../types/response";

export const getAllRoles = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetAllRolesRequest>,
    res: Response<GetAllRolesResponse>
  ) => {
    const result = await roleService.getAllRoles(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getRoleById = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<GetRoleByIdResponse>
  ) => {
    const result = await roleService.getRoleById(req);
    res.status(result.statusCode).json(result);
  },
  "NOT_FOUND"
);

export const createRole = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<CreateRoleRequest>,
    res: Response<CreateRoleResponse>
  ) => {
    const result = await roleService.createRole(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateRole = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, UpdateRoleRequest>,
    res: Response<UpdateRoleResponse>
  ) => {
    const result = await roleService.updateRole(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const deleteRole = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<DeleteRoleResponse>
  ) => {
    const result = await roleService.deleteRole(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);

export const assignFunction = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, AssignFunctionToRoleRequest[]>,
    res: Response<AssignFunctionResponse>
  ) => {
    const result = await roleFunctionService.assignFunctionToRole(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const getFunctionsByUser = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ id: string }>,
    res: Response<GetFunctionsByUserResponse>
  ) => {
    const result = await roleFunctionService.getFunctionsByUser(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getFunctionsByRole = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, {}, { status: string }>,
    res: Response<GetFunctionsByRoleResponse>
  ) => {
    const result = await roleFunctionService.getFunctionsByRole(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getAvailableFunctionsForRole = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<{ id: string }>,
    res: Response<GetAvailableFunctionsForRoleResponse>
  ) => {
    const result = await roleFunctionService.getUnassignedLeafFunctionsByRole(
      req
    );
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const updateRoleFunction = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, UpdateRoleFunctionRequest>,
    res: Response<UpdateRoleFunctionResponse>
  ) => {
    const result = await roleFunctionService.updateRoleFunction(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const removeFunctionFromRole = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<DeleteRoleFunctionResponse>
  ) => {
    const result = await roleFunctionService.removeFunctionFromRole(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const getFunctionsByRoleAndLevel = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, {}, { level?: string, functionId: string, status?: string }>,
    res: Response<GetRoleFunctionsByRoleAndLevelResponse>
  ) => {
    const result = await roleFunctionService.getRoleFunctionsByRoleAndLevel(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);