import prisma from "../config/prisma.config";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";
import { BaseEmployeeContract } from "../types/response/employeeContract";

export const findAllEmployeeContracts = async (): Promise<BaseEmployeeContract[]> => {
  const contracts = await prisma.employee_contract.findMany({
    where: { Status: { not: STATUS.DELETED } },
    select: {
      Id: true,
      ContractDetails: true,
      ContractNumber: true,
    },
    orderBy: { CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc },
  });

  return contracts.map(contract => ({
    id: contract.Id.toString(),
    contractDetails: contract.ContractDetails || "",
    contractNumber: contract.ContractNumber || "",
  }));
};

export const searchEmployeeContracts = async (search: string): Promise<BaseEmployeeContract[]> => {
  const contracts = await prisma.employee_contract.findMany({
    where: {
      Status: { not: STATUS.DELETED },
      OR: [
            { ContractDetails: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
        { ContractNumber: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
      ],
    },
    select: {
      Id: true,
      ContractDetails: true,
      ContractNumber: true,
    },
    orderBy: { CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc },
  });

  return contracts.map(contract => ({
    id: contract.Id.toString(),
    contractDetails: contract.ContractDetails || "",
    contractNumber: contract.ContractNumber || "",
  }));
};