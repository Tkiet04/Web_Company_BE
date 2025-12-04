import { BaseResponse } from "./base";

export interface Department {
  id: string;
  code: string;
  name: string;
  parentId?: string;
  leaderId?: string;
  departmentType?: string;
  level: number;
  status: string;
  createdBy?: string;
  createdOn?: string;
  modifiedBy?: string;
  modifiedOn?: string;
  description?: string;
  location?: string;
}

export interface BaseDepartment {
  id: string;
  name: string;
  level: number;
}

export type GetAllDepartmentResponse = BaseResponse<Department[]>;
export type GetAllBaseDepartmentResponse = BaseResponse<BaseDepartment[]>;
export type GetDepartmentByIdResponse = BaseResponse<Department>;
export type CreateDepartmentResponse = BaseResponse<Department>;
export type UpdateDepartmentResponse = BaseResponse<Department>;
export type DeleteDepartmentResponse = BaseResponse<null>;
