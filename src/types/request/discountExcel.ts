import { DiscountValidColumn } from "../../constant";
import { BaseListRequest } from "./base";

export interface DiscountImportRow {
  id: string;
  name: string;
  productCode: string;
  description: string;
  discountValue: number;
  discountType: string;
  minQuantity: number;
  note: string;
  validFrom: string;
  validTo?: string;
  createdBy: string;
  customFields?: Record<string, any>;
}

export interface ImportResult extends DiscountImportRow {
  success: boolean;
  row: number;
  errors?: string[];
}

export interface ExportDiscountOptions {
  columns?: DiscountValidColumn[];
  filters?: BaseListRequest;
}

export type ExportFormat = 'xlsx' | 'xlsm' | 'csv';

export interface ExcelColumnConfig {
  key: string;        
  header: string;     
  width?: number;      
}

export interface DiscountImportViRow {
    name: string;
    productCode: string;
    description: string;
    discountValue: string;
    discountType: string;
    minQuantity: string;
    note: string;
    validFrom: string;
    validTo?: string;
    [key: string]: string | undefined;
}

export type DiscountExcelImportRequest = DiscountImportRow;
export type DiscountExcelExportRequest = ExportDiscountOptions & { 
  format?: ExportFormat; 
  withHeader?: boolean; 
};