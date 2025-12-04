import { departmentDb } from "../db";
import { generateId } from "../utils/id.generator";
import { AppError } from "../utils/AppError";
import prisma from "../config/prisma.config";

import type {
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
  AuthWithBody,
  AuthenticatedRequest,
  AuthWithParams,
} from "../types/request";
import type {
  CreateDepartmentResponse,
  DeleteDepartmentResponse,
  GetDepartmentByIdResponse,
  UpdateDepartmentResponse,
  GetAllDepartmentResponse,
  GetAllBaseDepartmentResponse,
} from "../types/response";
import { ResponseHelper } from "../utils/response";

import { STATUS } from "../constant";

export const getAllBaseDepartments = async (): Promise<GetAllBaseDepartmentResponse> => {
  const departments = await departmentDb.getAllDepartmentForSelect();
  
  return ResponseHelper.success(departments, "Danh sách phòng ban cơ bản đã được lấy thành công", "DEPARTMENTS_RETRIEVED", 200);
};

export const getAllDepartments = async (req: any): Promise<GetAllDepartmentResponse> => {
  const filters = {
    level: req.query.level ? Number(req.query.level) : undefined,
    status: req.query.status,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  };

  const departments = await departmentDb.getAllDepartments(filters);
  
  return ResponseHelper.success(
    departments.map(dept => ({
      ...dept,
      name: dept.name || '',
      code: dept.code || '',
      parentId: dept.parentId || '',
      level: dept.level || 0,
      status: dept.status || STATUS.ACTIVE 
    })),
    "Tất cả phòng ban đã được lấy thành công",
    "DEPARTMENTS_RETRIEVED",
    200
  );
};

export const getDepartmentById = async (
  req: AuthWithParams<{ id: string }>
): Promise<GetDepartmentByIdResponse> => {
  const { id } = req.params;

  const result = await departmentDb.findDepartmentById(id);
  if (!result) {
    throw new AppError("Phòng ban không tồn tại", 404);
  }

  return ResponseHelper.success(result, "Phòng ban đã được lấy thành công", "DEPARTMENT_RETRIEVED", 200);
};

export const createDepartment = async (
    req: AuthWithBody<CreateDepartmentRequest>
    ): Promise<CreateDepartmentResponse> => {
  const { code, name, parentId, leaderId, departmentType, description, location } = req.body;
  
  const isDepartmentCodeExists = await departmentDb.findByCode(code);
  if (isDepartmentCodeExists) {
    throw new AppError("Mã phòng ban đã tồn tại", 409);
  }

  // check if name is already exists in the same level
  if (name) {
    const duplicateNameDepartment = await prisma.departments.findFirst({
      where: {
        Name: name,
        ParentId: parentId ? BigInt(parentId) : null,
        Status: { not: STATUS.DELETED }
      }
    });
    if (duplicateNameDepartment) {
      throw new AppError("Tên phòng ban đã tồn tại ở cùng cấp dưới phòng ban cha này", 409);
    }

    if (parentId) {
      const parentDepartment = await prisma.departments.findFirst({
        where: {
          Id: BigInt(parentId),
          Status: { not: STATUS.DELETED }
        }
      });
      
      if (parentDepartment && parentDepartment.Name === name) {
        throw new AppError("Tên phòng ban con không được trùng với tên phòng ban cha", 409);
      }
    }
  }

  if (leaderId) {
    const employee = await prisma.employees.findFirst({
      where: {
        Id: BigInt(leaderId),
        Status: STATUS.ACTIVE
      }
    });
    if (!employee) {
      throw new AppError("ID người lãnh đạo không tồn tại", 422);
    }
  }

  // check if department type is already exists
  if (departmentType) {
    const departmentTypeRecord = await prisma.codes.findFirst({
        where: {
        Code: departmentType,
        Status: { not: STATUS.DELETED },
        CodeTypeId: {
            in: await prisma.code_type.findMany({
            where: {
                Name: "DepartmentType",
                Status: STATUS.ACTIVE
            },
            select: { Id: true }
            }).then(types => types.map(t => t.Id))
        }
        }
    });
    if (!departmentTypeRecord) {
        throw new AppError("Loại phòng ban không tồn tại hoặc không hợp lệ", 422);
    }
    }

  const id = generateId();
  const result = await departmentDb.create({
    id,
    code: req.body.code,
    name: req.body.name,
    parentId: req.body.parentId,
    leaderId: req.body.leaderId,
    departmentType: req.body.departmentType,
    createdBy: req.user.name,
    description: req.body.description,
    location: req.body.location,
  });

  return ResponseHelper.success(
    result,
    "Phòng ban đã được tạo thành công",
    "DEPARTMENT_CREATED",
    201
  );
};

export const updateDepartment = async (
  req: AuthenticatedRequest<{ id: string }, UpdateDepartmentRequest>
): Promise<UpdateDepartmentResponse> => {
  const { id } = req.params;
  const { code, name, parentId, leaderId, departmentType, status, description, location } = req.body;
  
  const currentDepartment = await departmentDb.findDepartmentById(id);
  if (!currentDepartment) {
    throw new AppError("Phòng ban không tồn tại", 404);
  }
  
  const isDepartmentCodeExists = await departmentDb.findByCodeExcludingSelf(code, id);
  if (isDepartmentCodeExists) {
    throw new AppError("Mã phòng ban đã tồn tại", 409);
  }

  if (name) {
    const duplicateNameDepartment = await prisma.departments.findFirst({
      where: {
        Name: name,
        ParentId: parentId ? BigInt(parentId) : null,
        Id: { not: BigInt(id) },
        Status: { not: STATUS.DELETED }
      }
    });
    if (duplicateNameDepartment) {
      throw new AppError("Tên phòng ban đã tồn tại ở cùng cấp dưới phòng ban cha này", 409);
    }

    if (parentId) {
      const parentDepartment = await prisma.departments.findFirst({
        where: {
          Id: BigInt(parentId),
          Status: { not: STATUS.DELETED }
        }
      });
      
      if (parentDepartment && parentDepartment.Name === name) {
        throw new AppError("Tên phòng ban con không được trùng với tên phòng ban cha", 409);
      }
    }

    const childDepartments = await prisma.departments.findMany({
      where: {
        ParentId: BigInt(id),
        Status: { not: STATUS.DELETED }
      }
    });

    const hasChildWithSameName = childDepartments.some(child => child.Name === name);
    if (hasChildWithSameName) {
      throw new AppError("Tên phòng ban cha không được trùng với tên của bất kỳ phòng ban con nào", 409);
    }
  }

  if (leaderId) {
    const employee = await prisma.employees.findFirst({
      where: {
        Id: BigInt(leaderId),
        Status: STATUS.ACTIVE
      }
    });
    if (!employee) {
      throw new AppError("ID người lãnh đạo không tồn tại", 422);
    }
  }

  if (departmentType) {
    const departmentTypeRecord = await prisma.codes.findFirst({
        where: {
        Code: departmentType,
        Status: { not: STATUS.DELETED },
        CodeTypeId: {
            in: await prisma.code_type.findMany({
            where: {
                Name: "DepartmentType",
                Status: STATUS.ACTIVE
            },
            select: { Id: true }
            }).then(types => types.map(t => t.Id))
        }
        }
    });
    if (!departmentTypeRecord) {
        throw new AppError("Loại phòng ban không tồn tại hoặc không hợp lệ", 422);
    }
  }

  const result = await departmentDb.update(id, {
    ...req.body,
    modifiedBy: req.user.name,
  });

  if (!result) {
    throw new AppError("Phòng ban không tồn tại", 404);
  }

  if (status && status !== currentDepartment.status) {
    if (status === STATUS.INACTIVE) {
      await departmentDb.updateAllChildDepartmentsStatus(id, STATUS.INACTIVE, req.user.name);
      await departmentDb.updateEmployeePositionsByDepartment(id, STATUS.DELETED, req.user.name);
      const allChildDepartments = await departmentDb.getAllChildDepartments(id);
      for (const childDept of allChildDepartments) {
        await departmentDb.updateEmployeePositionsByDepartment(childDept.id, STATUS.DELETED, req.user.name);
      }
    }
    else if (status === STATUS.ACTIVE) {
        // update all child departments status to ACT
      await departmentDb.updateAllChildDepartmentsStatus(id, "ACT", req.user.name);
    }
  }

  return ResponseHelper.success(
    result,
    "Phòng ban đã được cập nhật thành công",
    "DEPARTMENT_UPDATED",
    200
  );
};

export const deleteDepartment = async (
  req: AuthWithParams<{ id: string }>
): Promise<DeleteDepartmentResponse> => {
  const { id } = req.params;

  const result = await departmentDb.remove(id, req.user.name);
  if (!result) {
    throw new AppError("Phòng ban không tồn tại", 404);
  }

  return ResponseHelper.success(null, "Phòng ban đã được xóa thành công", "DEPARTMENT_DELETED", 200);
};