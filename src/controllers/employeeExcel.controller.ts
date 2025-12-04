import { Request, Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as employeeExcelService from "../services/employeeExcel.service";
import { ResponseHelper } from "../utils/response";
import { AuthWithBody, QueryRequest } from "../types/request/base";
import { EmployeeExcelExportRequest, EmployeeExcelImportRequest } from "../types/request/employeeExcel";

export const exportEmployees = catchAsyncErrorWithCode(
  async (req: QueryRequest<any>, res: Response) => {
    const exportRequest: EmployeeExcelExportRequest = {
      columns: req.query.columns ? 
        (Array.isArray(req.query.columns) ? req.query.columns : (req.query.columns as string).split(',')) 
        : ['id', 'employeeCode', 'firstName', 'lastName', 'fullName', 'email', 'phone', 'status'],
      pageNum: parseInt(req.query.pageNum as string) || 1,
      pageSize: parseInt(req.query.pageSize as string) || 1000,
      search: req.query.search as string,
      searchBy: req.query.searchBy as string,
      sortBy: req.query.sortBy as string || 'createdOn',
      sortDirection: req.query.sortDirection as 'asc' | 'desc' || 'desc',
      status: req.query.status as any,
    };

    const result = await employeeExcelService.exportEmployeesToExcel(exportRequest);

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
    res.send(result.fileBuffer);
  }
);

export const getImportTemplate = catchAsyncErrorWithCode(
  async (req: Request, res: Response) => {
    const result = await employeeExcelService.getEmployeeImportTemplate();

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
    res.send(result.fileBuffer);
  }
);

export const importEmployees = catchAsyncErrorWithCode(
  async (req: AuthWithBody<any>, res: Response) => {
    if (!req.file) {
      res.status(400).json(
        ResponseHelper.error("File import không được để trống", "FILE_REQUIRED")
      );
      return;
    }

    const importRequest: EmployeeExcelImportRequest = {
      file: req.file,
      sendEmail: req.body.sendEmail === 'true' || req.body.sendEmail === true,
    };

    const result = await employeeExcelService.importEmployeesFromExcel(
      importRequest,
      req.user.id
    );

    const statusCode = result.success ? 200 : 400;
    const code = result.success ? "IMPORT_SUCCESS" : "IMPORT_FAILED";

    res.status(statusCode).json(
      ResponseHelper.success(result, result.message, code, statusCode)
    );
  }
);
