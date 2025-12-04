import prisma from "../config/prisma.config";
import { STATUS } from "../constant";
import { SORT_DIRECTION } from "../constant/sort_direction.constant";

export const getAllDepartmentForSelect = async (): Promise<Array<{ id: string; name: string; level: number}>> => {
  const departments = await prisma.departments.findMany({
    where: { Status: STATUS.ACTIVE },
    select: {
      Id: true,
      Code: true,
      Name: true,
      Level: true,
    },
    orderBy: { Code: SORT_DIRECTION.ASC },
  });
  return departments.map(dep => ({
    id: dep.Id.toString(),
    name: dep.Code + " - " + dep.Name,
    level: dep.Level ?? 0,
  }));
};

export const getAllDepartments = async (filters?: {
  level?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
}) => {
  const where: any = { Status: { not: STATUS.DELETED } };

  if (filters?.status) {
    where.Status = filters.status;
  }

  if (filters?.level !== undefined) {
    where.Level = Number(filters.level);
  }

  if (filters?.startDate) {
    where.CreatedOn = {
      ...(where.CreatedOn || {}),
      gte: new Date(filters.startDate),
    };
  }

  if (filters?.endDate) {
    where.CreatedOn = {
      ...(where.CreatedOn || {}),
      lte: new Date(filters.endDate),
    };
  }

  const departments = await prisma.departments.findMany({
    where,
    orderBy: { Code: SORT_DIRECTION.ASC },
  });
  return departments.map(dep => ({
    id: dep.Id.toString(),
    code: dep.Code || '',
    name: dep.Name || '',
    parentId: dep.ParentId?.toString() || '',
    leaderId: dep.LeaderId?.toString() || '',
    departmentType: dep.DepartmentType || '',
    level: dep.Level || 0,
    status: dep.Status || STATUS.ACTIVE,
    createdBy: dep.CreatedBy || '',
    createdOn: dep.CreatedOn?.toISOString() || '',
    description: dep.Description || '',
    location: dep.Location || '',
    modifiedBy: dep.ModifiedBy || '',
    modifiedOn: dep.ModifiedOn?.toISOString() || '',
  }));
};

export const findDepartmentById = async (id: string) => {
  const department = await prisma.departments.findFirst({
    where: { 
      Id: BigInt(id),
      Status: {not: STATUS.DELETED }
    },
  });
  
  if (!department) return null;
  
  return {
    id: department.Id.toString(),
    code: department.Code || '',
    name: department.Name || '',
    parentId: department.ParentId?.toString() || '',
    leaderId: department.LeaderId?.toString() || '',
    departmentType: department.DepartmentType || '',
    level: department.Level || 0,
    status: department.Status || STATUS.ACTIVE,
    createdBy: department.CreatedBy || '',
    createdOn: department.CreatedOn?.toISOString() || '',
    description: department.Description || '',
    location: department.Location || '',
    modifiedBy: department.ModifiedBy || '',
    modifiedOn: department.ModifiedOn?.toISOString() || '',
  };
};

export const findByCode = async (code: string) => {
  return await prisma.departments.findFirst({
    where: { 
      Code: code,
      Status: {not: STATUS.DELETED }
    },
  });
};

export const findByCodeExcludingSelf = async (code: string, id: string) => {
  return await prisma.departments.findFirst({
    where: { 
      Code: code,
      Id: { not: BigInt(id) },
      Status: {not: STATUS.DELETED }
    },
  });
};

export const create = async (data: {
  id: string;
  code: string;
  name: string;
  parentId?: string;
  leaderId?: string;
  departmentType?: string;
  createdBy: string;
  description?: string;
  location?: string;
}) => {
  const department = await prisma.departments.create({
    data: {
      Id: BigInt(data.id),
      Code: data.code,
      Name: data.name,
      ParentId: data.parentId ? BigInt(data.parentId) : null,
      LeaderId: data.leaderId ? BigInt(data.leaderId) : null,
      DepartmentType: data.departmentType,
      Level: 1, 
      Status: STATUS.ACTIVE,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
      Description: data.description || '',
      Location: data.location || '',
    },
  });
  
  return {
    id: department.Id.toString(),
    code: department.Code || '',
    name: department.Name || '',
    parentId: department.ParentId?.toString() || '',
    leaderId: department.LeaderId?.toString() || '',
    departmentType: department.DepartmentType || '',
    level: department.Level || 0,
    status: department.Status || STATUS.ACTIVE,
    createdBy: department.CreatedBy || '',
    createdOn: department.CreatedOn?.toISOString() || '',
    modifiedBy: department.ModifiedBy || '',
    modifiedOn: department.ModifiedOn?.toISOString() || '',
    description: department.Description || '',
    location: department.Location || '',
  };
};

export const update = async (id: string, data: {
  code: string;
  name: string;
  parentId?: string;
  leaderId?: string;
  departmentType?: string;
  status?: string;
  modifiedBy: string;
  description?: string;
  location?: string;
}) => {
  const department = await prisma.departments.update({
    where: { Id: BigInt(id) },
    data: {
      Code: data.code,
      Name: data.name,
      ParentId: data.parentId ? BigInt(data.parentId) : null,
      LeaderId: data.leaderId ? BigInt(data.leaderId) : null,
      DepartmentType: data.departmentType,
      Status: data.status,
      ModifiedBy: data.modifiedBy,
      ModifiedOn: new Date(),
      Description: data.description || '',
      Location: data.location || '',
    },
  });
  
  return {
    id: department.Id.toString(),
    code: department.Code || '',
    name: department.Name || '',
    parentId: department.ParentId?.toString() || '',
    leaderId: department.LeaderId?.toString() || '',
    departmentType: department.DepartmentType || '',
    level: department.Level || 0,
    status: department.Status || STATUS.ACTIVE,
    createdBy: department.CreatedBy || '',
    createdOn: department.CreatedOn?.toISOString() || '',
    modifiedBy: department.ModifiedBy || '',
    modifiedOn: department.ModifiedOn?.toISOString() || '',
    description: department.Description || '',
    location: department.Location || '',
  };
};

export const getAllChildDepartments = async (parentId: string) => {
  const allChildDepartments: any[] = [];
  
  // recursive function to get all child departments
  const getChildrenRecursively = async (departmentId: string) => {
    const childDepartments = await prisma.departments.findMany({
      where: {
        ParentId: BigInt(departmentId),
        Status: {not: STATUS.DELETED }
      },
    });
    
    for (const dept of childDepartments) {
      const departmentData = {
        id: dept.Id.toString(),
        code: dept.Code || '',
        name: dept.Name || '',
        parentId: dept.ParentId?.toString() || '',
        leaderId: dept.LeaderId?.toString() || '',
        departmentType: dept.DepartmentType || '',
        level: dept.Level || 0,
        status: dept.Status || STATUS.ACTIVE,
        createdBy: dept.CreatedBy || '',
        createdOn: dept.CreatedOn?.toISOString() || '',
        modifiedBy: dept.ModifiedBy || '',
        modifiedOn: dept.ModifiedOn?.toISOString() || '',
        description: dept.Description || '',
        location: dept.Location || '',
      };
      
      allChildDepartments.push(departmentData);
      
      // recursive function to get child departments of child departments
      await getChildrenRecursively(dept.Id.toString());
    }
  };
  
  await getChildrenRecursively(parentId);
  return allChildDepartments;
};

export const getChildDepartments = async (parentId: string) => {
  const childDepartments = await prisma.departments.findMany({
    where: {
      ParentId: BigInt(parentId),
      Status: {not: STATUS.DELETED }
    },
  });
  
  return childDepartments.map(dept => ({
    id: dept.Id.toString(),
    code: dept.Code || '',
    name: dept.Name || '',
    parentId: dept.ParentId?.toString() || '',
    leaderId: dept.LeaderId?.toString() || '',
    departmentType: dept.DepartmentType || '',
    level: dept.Level || 0,
    status: dept.Status || STATUS.ACTIVE,
    createdBy: dept.CreatedBy || '',
    createdOn: dept.CreatedOn?.toISOString() || '',
    modifiedBy: dept.ModifiedBy || '',
    modifiedOn: dept.ModifiedOn?.toISOString() || '',
    description: dept.Description || '',
    location: dept.Location || '',
  }));
};

export const updateAllChildDepartmentsStatus = async (parentId: string, status: string, modifiedBy: string) => {
  // recursive function to update all child departments
  const updateChildrenRecursively = async (departmentId: string) => {
    // Cập nhật phòng ban con trực tiếp
    await prisma.departments.updateMany({
      where: {
        ParentId: BigInt(departmentId),
        Status: {not: STATUS.DELETED }
      },
      data: {
        Status: status,
        ModifiedBy: modifiedBy,
        ModifiedOn: new Date(),
      },
    });
    
    const childDepartments = await prisma.departments.findMany({
      where: {
        ParentId: BigInt(departmentId),
        Status: {not: STATUS.DELETED }
      },
      select: { Id: true }
    });
    
    for (const child of childDepartments) {
      await updateChildrenRecursively(child.Id.toString());
    }
  };
  
  await updateChildrenRecursively(parentId);
};

export const updateChildDepartmentsStatus = async (parentId: string, status: string, modifiedBy: string) => {
  await prisma.departments.updateMany({
    where: {
      ParentId: BigInt(parentId),
      Status: {not: STATUS.DELETED }
    },
    data: {
      Status: status,
      ModifiedBy: modifiedBy,
      ModifiedOn: new Date(),
    },
  });
};

export const updateEmployeePositionsByDepartment = async (departmentId: string, status: string, modifiedBy: string) => {
  await prisma.employee_position.updateMany({
    where: {
      DepartmentId: BigInt(departmentId),
      Status: {not: STATUS.DELETED }
    },
    data: {
      Status: status,
      ModifiedBy: modifiedBy,
      ModifiedOn: new Date(),
    },
  });
};

export const remove = async (id: string, modifiedBy: string) => {
  const department = await prisma.departments.update({
    where: { Id: BigInt(id) },
    data: {
      Status: STATUS.DELETED,
      ModifiedBy: modifiedBy,
      ModifiedOn: new Date(),
    },
  });
  
  return department;
};