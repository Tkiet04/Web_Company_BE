import { ValidColumn } from "../../constant";
import { BaseListRequest } from "./base";

export interface UserImportRow {
  userName: string;
  displayName: string;
  email: string;
  phone: string;
  customFields?: Record<string, any>;
}

export interface ImportResult extends UserImportRow {
  success: boolean;
  row: number;
  errors?: string[];
}

export interface ExportUsersOptions {
  columns?: ValidColumn[];
  filters?: BaseListRequest;
}

export type ExportFormat = 'xlsx' | 'xlsm' | 'csv';

export interface ExcelColumnConfig {
  key: string;        
  header: string;     
  width?: number;      
}

export interface UserImportViRow {
    displayName: string;
    userName: string;
    phone: string;
    email: string;
    [key: string]: string;
}

export type UserExcelImportRequest = UserImportRow;
export type UserExcelExportRequest = ExportUsersOptions & { 
  format?: ExportFormat; 
  withHeader?: boolean; 
};

export type DuplicateCheckResult = {
  usernameExists: boolean;
  emailExists: boolean;
  phoneExists: boolean;
  can_restore?: boolean;
  user_id?: string;
  can_create?: boolean;
};