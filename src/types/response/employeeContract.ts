import { BaseResponse } from "./base";

export interface BaseEmployeeContract {
  id: string;
  contractDetails: string;
  contractNumber: string;
}

export type GetAllBaseEmployeeContractResponse = BaseResponse<BaseEmployeeContract[]>;