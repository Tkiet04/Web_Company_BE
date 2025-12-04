import { BaseListRequest } from "./base";
import { EmployeeValidColumn } from "../../constant/employeeExcel.constant";

export interface EmployeeExcelExportRequest extends BaseListRequest {
  columns: EmployeeValidColumn[];
}

export interface EmployeeExcelImportRequest {
  file: Express.Multer.File;
  sendEmail?: boolean;
}

export interface EmployeeImportRow {
  employeeCode: string;
  firstName: string;
  lastName: string;
  userId?: string;
  userName?: string;
  dateOfBirth?: string;
  gender?: string;
  nationalId?: string;
  address?: string;
  phone?: string;
  email?: string;
  maritalStatus?: string;
}

export interface EmployeeImportViRow {
  "Mã số nhân viên": string;
  "Tên": string;
  "Họ": string;
  "Mã người dùng"?: string;
  "Tên đăng nhập"?: string;
  "Ngày sinh"?: string;
  "Giới tính"?: string;
  "CMND/CCCD"?: string;
  "Địa chỉ"?: string;
  "Số điện thoại"?: string;
  "Email"?: string;
  "Tình trạng hôn nhân"?: string;
}

export interface EmployeeImportResult {
  success: boolean;
  message: string;
  errors: string[];
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
  failedRows: Array<{
    row: number;
    data: EmployeeImportRow;
    errors: string[];
  }>;
}
