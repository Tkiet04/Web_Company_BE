import { PageResponse, BaseResponse } from "./base";

export interface BaseEmployee {
  id: string;
  fullName: string;
  employeeCode: string;
}

export type GetAllBaseEmployeeResponse = BaseResponse<BaseEmployee[]>;

export interface Employee {
  id: string;
  userId: string | null;
  userName: string | null;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  nationalId: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  maritalStatus: string | null;
  status: string;
  createdBy: string;
  createdOn: Date;
  modifiedBy: string | null;
  modifiedOn: Date | null;
}

export type GetAllEmployeesResponse = PageResponse<Employee>;
export type GetEmployeeByIdResponse = BaseResponse<Employee>;
export type CreateEmployeeResponse = BaseResponse<Employee>;
export type UpdateEmployeeResponse = BaseResponse<Employee>;
export type DeleteEmployeeResponse = BaseResponse<null>;
