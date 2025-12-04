import { BaseResponse, PageResponse } from "./base";

export interface EmployeePositionData {
  id: string;
  employeeCode: string;
  fullName: string;
  position: {
    id: string | null;
    title: string;
    code: string | null;
  } | null;
  department: {
    id: string | null;
    name: string;
    code: string | null;
  } | null;
  startDate: Date | null;
  managerName: string | null;
  isProbation: boolean;
}

export interface GetAllEmployeesWithPositionsResponse extends PageResponse<EmployeePositionData> {}

export interface EmployeePosition {
  id: string;
  employeeId: string;
  positionId: string | null;
  departmentId: string | null;
  managerId: string | null;
  buddyId: string | null;
  contractId: string | null;
  startDate: Date;
  endDate: Date | null;
  isProbation: boolean;
  note?: string | null;
  status: string;
  createdBy?: string;
  createdOn?: Date;
  modifiedBy?: string | null;
  modifiedOn?: Date | null;
}

export type CreateEmployeePositionResponse = BaseResponse<EmployeePosition>;
