import { BaseListRequest } from "./base";

export interface GetAllEmployeesWithPositionsRequest extends BaseListRequest {
    positionId?: string;
    departmentId?: string;
    startDateFrom?: string;
    startDateTo?: string;
}
export interface CreateEmployeePositionRequest {
  employeeId: string;
  positionId?: string;
  departmentId?: string;
  managerId?: string;
  buddyId?: string;
  contractId?: string;
  startDate: Date;
  endDate?: Date;
  isProbation?: boolean; 
  note?: string;
}

export interface UpdateEmployeePositionRequest {
  positionId?: string;
  departmentId?: string;
  managerId?: string;
  buddyId?: string;
  contractId?: string;
  startDate?: Date;
  endDate?: Date;
  isProbation?: boolean;
  note?: string;
}
