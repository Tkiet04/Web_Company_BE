import { AppError } from "../utils/AppError";
import { ResponseHelper } from "../utils/response";
import * as employeeDb from "../db/employee.db-prisma";
import {
  GetAllEmployeesResponse,
  GetEmployeeByIdResponse,
  CreateEmployeeResponse,
  UpdateEmployeeResponse,
  DeleteEmployeeResponse,
  GetAllBaseEmployeeResponse,
} from "../types/response/employee";
import {
  BaseListRequest,
  ParamsRequest,
  QueryRequest,
  AuthWithBody,
  AuthWithParams,
} from "../types/request/base";
import { extractListQueryParams } from "../utils/parser";
import * as userDb from "../db/user.db-prisma";
import {
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
} from "../types/request/employee";
import { BaseResponse } from "../types/response/base";
import { STATUS } from "../constant/status.constant";

export const getAllBaseEmployees = async (): Promise<GetAllBaseEmployeeResponse> => {
  const employees = await employeeDb.findAllBaseEmployees();
  return ResponseHelper.success(employees, "Lấy danh sách nhân viên thành công");
};

export const searchEmployees = async (search: string): Promise<GetAllBaseEmployeeResponse> => {
  const employees = await employeeDb.searchEmployees(search);
  return ResponseHelper.success(employees, "Tìm kiếm nhân viên thành công");
};

export const getAllBaseManager = async (): Promise<GetAllBaseEmployeeResponse> => {
  const employees = await employeeDb.findAllBaseEmployees();
  return ResponseHelper.success(employees, "Lấy danh sách nhân viên thành công");
};

export const getAllEmployees = async (
  req: QueryRequest<BaseListRequest>
): Promise<GetAllEmployeesResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { data, total } = await employeeDb.findAllEmployees({
    ...filters,
    ...pagination,
  });
  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy danh sách nhân viên thành công"
  );
};

export const getEmployeeById = async (
  req: ParamsRequest<{ id: string }>
): Promise<GetEmployeeByIdResponse> => {
  const { id } = req.params;
  const result = await employeeDb.findEmployeeById(id);
  if (!result) {
    throw AppError.notFound("Không tìm thấy nhân viên");
  }
  return ResponseHelper.success(result, "Lấy thông tin nhân viên thành công");
};

export const createEmployee = async (
  req: AuthWithBody<CreateEmployeeRequest>
): Promise<CreateEmployeeResponse> => {
  const { user, body } = req;
  if (!body) {
    throw AppError.badRequest("Dữ liệu không hợp lệ");
  }
  if (!body.firstName?.trim()) {
    throw AppError.badRequest("Tên là bắt buộc");
  }
  if (!body.lastName?.trim()) {
    throw AppError.badRequest("Họ đệm là bắt buộc");
  }
  const incomingUserId: any =
    (body as any).userId ??
    (body as any).linkedAccount ??
    (body as any).UserId ??
    (body as any).userID ??
    (body as any)?.user?.id ??
    (body as any)?.user?.Id;
  const normalizedUserId = incomingUserId != null ? String(incomingUserId).trim() : "";
  if (!normalizedUserId || !/^\d+$/.test(normalizedUserId)) {
    throw AppError.badRequest("Tài khoản là bắt buộc");
  }
  (body as any).userId = normalizedUserId;

  if (body.userId) {
    const user = await userDb.findUserById(body.userId);
    if (!user) {
      throw AppError.badRequest("Tài khoản không tồn tại");
    }
  }

  if (!body.employeeCode || !body.employeeCode.trim()) {
    let total = await employeeDb.getEmployeesCount(true);
    let next = total + 1;
    let generated = `EMP${String(next).padStart(3, '0')}`;
    let attempts = 0;
    while (attempts < 1000 && (await employeeDb.isEmployeeCodeExists(generated))) {
      next += 1;
      generated = `EMP${String(next).padStart(3, '0')}`;
      attempts += 1;
    }
    (body as any).employeeCode = generated;
  }

  const deletedEmployee = await employeeDb.findDeletedEmployeeByCode(body.employeeCode);
  const inactiveEmployee = await employeeDb.findInactiveEmployeeByCode(body.employeeCode);
  
  if (deletedEmployee || inactiveEmployee) {
    const employeeToReactivate = deletedEmployee || inactiveEmployee;

    if (body.userId) {
      const user = await userDb.findUserById(body.userId);
      if (!user) {
        throw AppError.badRequest("Tài khoản không tồn tại");
      }
      const used = await employeeDb.isEmployeeUserIdExists(body.userId, employeeToReactivate.Id.toString());
      if (used) {
        throw AppError.conflict("Tài khoản đã được liên kết với nhân viên khác");
      }
    }
    
    const result = await employeeDb.reactivateEmployee(employeeToReactivate.Id.toString(), body, user.id);
    return ResponseHelper.success(result, "Kích hoạt lại nhân viên thành công", "EMPLOYEE_REACTIVATED", 201);
  }

  if (body.employeeCode) {
    const employeeCodeExists = await employeeDb.isEmployeeCodeExists(body.employeeCode);
    if (employeeCodeExists) {
      throw AppError.conflict("Mã nhân viên đã tồn tại");
    }
  }

  if (body.email) {
    const emailExists = await employeeDb.isEmployeeEmailExists(body.email);
    if (emailExists) {
      throw AppError.conflict("Email đã tồn tại");
    }
  }

  if (body.phone) {
    const phoneExists = await employeeDb.isEmployeePhoneExists(body.phone);
    if (phoneExists) {
      throw AppError.conflict("Số điện thoại đã tồn tại");
    }
  }

  if (body.nationalId) {
    const nationalIdExists = await employeeDb.isEmployeeNationalIdExists(body.nationalId);
    if (nationalIdExists) {
      throw AppError.conflict("CMND/CCCD đã tồn tại");
    }
  }

  if (body.userId) {
    const userIdExists = await employeeDb.isUserIdLinkedToActiveEmployee(body.userId);
    if (userIdExists) {
      throw AppError.conflict("Tài khoản đã được liên kết với nhân viên khác");
    }
  }

  const result = await employeeDb.createEmployee(body, user.id);
  return ResponseHelper.success(result, "Tạo nhân viên thành công", "EMPLOYEE_CREATED", 201);
};

export const updateEmployee = async (
  req: AuthWithParams<{ id: string }> & AuthWithBody<UpdateEmployeeRequest>
): Promise<UpdateEmployeeResponse> => {
  const { id } = req.params;
  const { user, body } = req;
  const existingEmployee = await employeeDb.findEmployeeById(id);
  if (!existingEmployee) {
    throw AppError.notFound("Không tìm thấy nhân viên");
  }

  if (body.email) {
    const emailExists = await employeeDb.isEmployeeEmailExists(body.email, id);
    if (emailExists) {
      throw AppError.conflict("Email đã tồn tại");
    }
  }

  if (body.phone) {
    const phoneExists = await employeeDb.isEmployeePhoneExists(body.phone, id);
    if (phoneExists) {
      throw AppError.conflict("Số điện thoại đã tồn tại");
    }
  }

  if (body.nationalId) {
    const nationalIdExists = await employeeDb.isEmployeeNationalIdExists(body.nationalId, id);
    if (nationalIdExists) {
      throw AppError.conflict("CMND/CCCD đã tồn tại");
    }
  }

  if (body.userId) {
    const userIdExists = await employeeDb.isUserIdLinkedToActiveEmployee(body.userId, id);
    if (userIdExists) {
      throw AppError.conflict("Tài khoản đã được liên kết với nhân viên khác");
    }
  }

  if (body.status === STATUS.ACTIVE) {
    const targetUserId = body.userId ?? existingEmployee.userId;
    if (targetUserId) {
      const conflict = await employeeDb.isUserIdLinkedToActiveEmployee(String(targetUserId), id);
      if (conflict) {
        throw AppError.conflict("Không thể chuyển sang trạng thái hoạt động: tài khoản đã được liên kết với nhân viên khác đang hoạt động");
      }
    }
  }

  const result = await employeeDb.updateEmployee(id, body, user.id);
  if (!result) {
    throw AppError.notFound("Không thể cập nhật nhân viên");
  }

  return ResponseHelper.success(result, "Cập nhật nhân viên thành công");
};

export const deleteEmployee = async (
  req: AuthWithParams<{ id: string }>
): Promise<DeleteEmployeeResponse> => {
  const { id } = req.params;
  const { user } = req;
  const existingEmployee = await employeeDb.findEmployeeById(id);
  if (!existingEmployee) {
    throw AppError.notFound("Không tìm thấy nhân viên");
  }

  const success = await employeeDb.deleteEmployee(id, user.id);
  if (!success) {
    throw AppError.internal("Xóa nhân viên thất bại");
  }

  return ResponseHelper.success(null, "Xóa nhân viên thành công");
};

export const getLinkedEmployeeUserIds = async (): Promise<BaseResponse<string[]>> => {
  const linkedUserIds = await employeeDb.findLinkedEmployeeUserIds();
  return ResponseHelper.success(linkedUserIds, "Lấy danh sách ID tài khoản đã liên kết thành công");
};
