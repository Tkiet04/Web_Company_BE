import * as employeeContractDb from "../db/employeeContract.db-prisma";
import { ResponseHelper } from "../utils/response";
import { GetAllBaseEmployeeContractResponse } from "../types/response/employeeContract";

export const getAllEmployeeContracts = async (): Promise<GetAllBaseEmployeeContractResponse> => {
  const contracts = await employeeContractDb.findAllEmployeeContracts();
  
  return ResponseHelper.success(
    contracts,
    "Lấy danh sách hợp đồng nhân viên thành công"
  );
};

export const searchEmployeeContracts = async (search: string): Promise<GetAllBaseEmployeeContractResponse> => {
  const contracts = await employeeContractDb.searchEmployeeContracts(search);
  
  return ResponseHelper.success(
    contracts,
    "Tìm kiếm hợp đồng nhân viên thành công"
  );
};