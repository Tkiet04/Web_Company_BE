import { roleDb } from "../db";
import { generateId } from "../utils/id.generator";
import { AppError } from "../utils/AppError";
import type {
  CreateRoleRequest,
  UpdateRoleRequest,
  GetAllRolesRequest,
  AuthWithBody,
  AuthenticatedRequest,
  AuthWithParams,
  QueryRequest,
} from "../types/request";
import type {
  CreateRoleResponse,
  DeleteRoleResponse,
  GetAllRolesResponse,
  GetRoleByIdResponse,
  UpdateRoleResponse,
} from "../types/response";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";

export const getAllRoles = async (
  req: QueryRequest<GetAllRolesRequest>
): Promise<GetAllRolesResponse> => {
  const { pagination, filters } = extractListQueryParams<GetAllRolesRequest>(
    req.query
  );
  const { data, total } = await roleDb.findAllRole({
    ...filters,
    ...pagination,
  });

  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy danh sách vai trò thành công"
  );
};

export const getRoleById = async (
  req: AuthWithParams<{ id: string }>
): Promise<GetRoleByIdResponse> => {
  const { id } = req.params;

  const result = await roleDb.findRoleById(id);
  if (!result) {
    throw AppError.notFound("Không tìm thấy vai trò");
  }

  return ResponseHelper.success(result, "Lấy danh sách vai trò thành công");
};

export const createRole = async (
  req: AuthWithBody<CreateRoleRequest>
): Promise<CreateRoleResponse> => {
  const { name } = req.body;
  const isRoleNameExists = await roleDb.findByName(name);
  if (isRoleNameExists) {
    throw new AppError(`Tên vai trò \"${name}\" đã tồn tại`, 409);
  }

  const id = generateId();
  const result = await roleDb.create({
    id,
    ...req.body,
    createdBy: req.user.name,
  });

  return ResponseHelper.success(
    result,
    "Tạo vai trò thành công",
    "ROLE_CREATED",
    201
  );
};

export const updateRole = async (
  req: AuthenticatedRequest<{ id: string }, UpdateRoleRequest>
): Promise<UpdateRoleResponse> => {
  const { id } = req.params;
  const { name } = req.body;
  const isRoleNameExists = await roleDb.findByNameExcludingSelf(name, Number(id));
  if (isRoleNameExists) {
    throw new AppError(`Tên vai trò \"${name}\" đã tồn tại`, 409);
  }
  const result = await roleDb.update(id, {
    ...req.body,
    modifiedBy: req.user.name,
  });

  if (!result) {
    throw AppError.notFound("Không tìm thấy vai trò");
  }

  return ResponseHelper.success(
    result,
    "Cập nhật vai trò thành công",
    "ROLE_UPDATED",
    200
  );
};

export const deleteRole = async (
  req: AuthWithParams<{ id: string }>
): Promise<DeleteRoleResponse> => {
  const { id } = req.params;

  const role = await roleDb.findRoleById(id);
  if (role?.isSystemRole) {
    throw new AppError("Không thể xóa vai trò hệ thống", 400);
  };
  const result = await roleDb.remove(id, req.user.name);
  if (!result) {
    throw AppError.notFound("Không tìm thấy vai trò");
  }

  return ResponseHelper.success(null, "Xoá vai trò thành công");
};
