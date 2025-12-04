import { Request, Response } from "express";
import * as employeeContractService from "../services/employeeContract.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { GetAllBaseEmployeeContractResponse } from "../types/response/employeeContract";

export const getAllEmployeeContracts = catchAsyncErrorWithCode(
  async (req: Request, res: Response<GetAllBaseEmployeeContractResponse>) => {
    const result = await employeeContractService.getAllEmployeeContracts();
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const searchEmployeeContracts = catchAsyncErrorWithCode(
  async (req: Request, res: Response<GetAllBaseEmployeeContractResponse>) => {
    const { search } = req.query;
    let result;
    if (!search || typeof search !== "string") {
      result = await employeeContractService.getAllEmployeeContracts();
    } else {
      result = await employeeContractService.searchEmployeeContracts(search);
    }
    res.status(result.statusCode).json(result);
  },
  "SEARCH_ERROR"
);
