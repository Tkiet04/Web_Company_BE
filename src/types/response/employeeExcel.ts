import { Employee } from "./employee";

export interface EmployeeExportRow {
  "Mã nhân viên": string;
  "Mã người dùng": string | null;
  "Tên đăng nhập": string | null;
  "Mã số nhân viên": string;
  "Tên": string;
  "Họ": string;
  "Họ và tên": string | null;
  "Ngày sinh": string | null;
  "Giới tính": string | null;
  "CMND/CCCD": string | null;
  "Địa chỉ": string | null;
  "Số điện thoại": string | null;
  "Email": string | null;
  "Tình trạng hôn nhân": string | null;
  "Trạng thái": string;
  "Ngày tạo": string;
  "Người tạo": string;
  "Ngày sửa": string | null;
  "Người sửa": string | null;
}

export interface EmployeeExcelImportSummary {
  total: number;
  successful: number;
  failed: number;
  details: {
    created: number;
    duplicates: number;
    errors: number;
  };
  failedRows: Array<{
    row: number;
    employeeCode: string;
    errors: string[];
  }>;
}
