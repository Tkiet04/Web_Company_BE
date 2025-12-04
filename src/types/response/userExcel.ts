import { BaseResponse } from '../response/base';
import { ImportResult } from '../request/userExcel';

export interface UserExcelImportSummary {
  total: number;
  success: number;
  failure: number;
}

export type UserExcelImportResponse = BaseResponse<{
  results: ImportResult[];
  summary: UserExcelImportSummary;
}>;

export interface ExportFileResult {
  fileBuffer: Buffer;
  fileName: string;
  contentType: string;
}

export type UserExcelExportResponse = ExportFileResult;

export interface UserExportRow {
  id: string;
  userName: string;
  email: string;
  displayName?: string;
  phone?: string;
  isEmailConfirmed: boolean;
  isPhoneConfirmed: boolean;
  roleName?: string | null;
  status?: string | null;
  createdOn?: Date | null;
  createdBy?: string;
  modifiedOn?: Date;
  modifiedBy?: string;
}