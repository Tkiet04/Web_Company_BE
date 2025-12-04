import { BaseResponse } from '../response/base';
import { ImportResult } from '../request/discountExcel';

export interface DiscountExcelImportSummary {
  total: number;
  success: number;
  failure: number;
}

export type DiscountExcelImportResponse = BaseResponse<{
  results: ImportResult[];
  summary: DiscountExcelImportSummary;
}>;

export interface ExportFileResult {
  fileBuffer: Buffer;
  fileName: string;
  contentType: string;
}

export type DiscountExcelExportResponse = ExportFileResult;

export interface DiscountExportRow {
  id: string;
  name: string;
  productId: string;
  productCode: string;
  description: string;
  discountValue: string;
  discountType: string;
  minQuantity: string;
  note: string;
  status: string;
  validFrom: string;
  validTo: string;
  createdOn?: Date | null;
  createdBy?: string;
  modifiedOn?: Date;
  modifiedBy?: string;
  usageCount?: number;
}