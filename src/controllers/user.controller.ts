import { Response } from "express";
import * as userService from "../services/user.service";
import * as userExcelService from "../services/userExcel.service";
import { ResponseHelper, sendFileResponse } from "../utils/response";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";

import {
  UpdatePasswordRequest,
  CreateUserRequest,
  UpdateUserRequest,
} from "../types/request/user";
import {
  AuthenticatedRequest,
  AuthOnlyRequest,
  AuthWithBody,
  AuthWithParams,
  BaseListRequest,
  ParamsRequest,
  BodyRequest,
} from "../types/request";
import {
  AssignRoleResponse,
  CreateUserResponse,
  DeleteUserResponse,
  GetAllUsersResponse,
  GetRoleResponse,
  GetUserByIdResponse,
  GetUserWithRoleResponse,
  RemoveRoleResponse,
  UnlockUserResponse,
  UpdatePasswordResponse,
  UpdateUserResponse,
} from "../types/response";
import { Request } from "express";
import {
  UserExcelImportRequest,
  UserExcelExportRequest,
} from "../types/request/userExcel";
import { UserExcelImportResponse } from "../types/response/userExcel";

export const getAllUsers = catchAsyncErrorWithCode(
  async (
    req: BodyRequest<BaseListRequest>,
    res: Response<GetAllUsersResponse>
  ) => {
    const result = await userService.getAllUsers(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getUserById = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ id: string }>,
    res: Response<GetUserByIdResponse>
  ) => {
    const result = await userService.getUserById(req);
    res.status(result.statusCode).json(result);
  },
  "NOT_FOUND"
);

export const getUserByIdWithRoles = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response<GetUserWithRoleResponse>) => {
    const result = await userService.getUserByIdWithRoles(req);
    res.status(result.statusCode).json(result);
  },
  "NOT_FOUND"
);

export const createUser = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<CreateUserRequest>,
    res: Response<CreateUserResponse>
  ) => {
    const result = await userService.createUser(req);
    res.status(result.statusCode).json(result);
  },
  "CREATED_ERROR"
);

export const updateUser = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, UpdateUserRequest>,
    res: Response<UpdateUserResponse>
  ) => {
    const result = await userService.updateUser(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const updatePassword = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<UpdatePasswordRequest>,
    res: Response<UpdatePasswordResponse>
  ) => {
    await userService.updatePassword(req);
    res
      .status(200)
      .json(ResponseHelper.success(null, "Password updated successfully"));
  },
  "UPDATE_ERROR"
);

export const deleteUser = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<DeleteUserResponse>
  ) => {
    const result = await userService.deleteUser(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);

export const resetPassword = catchAsyncErrorWithCode(
  async (req: AuthWithBody<{ id: string }>, res: Response) => {
    const { id } = req.body;
    const result = await userService.resetUserPassword(id);
    res.status(result.statusCode).json(result);
  },
  "RESET_PASSWORD_ERROR"
);

export const unlockUser = catchAsyncErrorWithCode(
  async (req: BodyRequest<{id: string}>, res: Response<UnlockUserResponse>) => {
    const result = await userService.unlockUser(req);
    res.status(result.statusCode).json(result);
  },
  "UNLOCK_USER_ERROR"
);

export const assignRole = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ userId: string }>,
    res: Response<AssignRoleResponse>
  ) => {
    const result = await userService.assignRole(req);
    res.status(result.statusCode).json(result);
  },
  "ASSIGN_ROLE_ERROR"
);

export const getRole = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ userId: string }>,
    res: Response<GetRoleResponse>
  ) => {
    const result = await userService.getRole(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ROLE_ERROR"
);

export const removeRole = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ userId: string }>,
    res: Response<RemoveRoleResponse>
  ) => {
    const result = await userService.removeRole(req);
    res.status(result.statusCode).json(result);
  },
  "REMOVE_ROLE_ERROR"
);

export const importUsers = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<{ parsedRows: UserExcelImportRequest[] }>,
    res: Response<UserExcelImportResponse>
  ) => {
    const result = await userExcelService.importUsers(
      req.body.parsedRows,
      req.user.name
    );
    res.status(result.statusCode).json(result);
  },
  "IMPORT_ERROR"
);

export const exportUsers = catchAsyncErrorWithCode(
  async (req: BodyRequest<UserExcelExportRequest>, res: Response) => {
    const fileData = await userExcelService.exportUsersAndGenerateExcelFile(
      req.body
    );
    sendFileResponse(res, fileData);
  },
  "EXPORT_ERROR"
);

export const downloadUserImportTemplate = catchAsyncErrorWithCode(
  async (req: Request, res: Response) => {
    const fileData = await userExcelService.generateUserImportTemplateExcel();
    sendFileResponse(res, fileData);
  },
  "EXPORT_TEMPLATE_ERROR"
);
