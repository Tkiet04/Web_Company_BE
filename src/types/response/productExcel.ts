import { BaseResponse } from '../response/base';
import { ProductImportResult } from '../request/productExcel';

export interface ProductExcelImportSummary {
  total: number;
  success: number;
  failure: number;
}

export type ProductExcelImportResponse = BaseResponse<{
  results: ProductImportResult[];
  summary: ProductExcelImportSummary;
}>;

export interface ExportFileResult {
  fileBuffer: Buffer;
  fileName: string;
  contentType: string;
}

export type ProductExcelExportResponse = ExportFileResult;

export interface ProductExportRow {
  id: string;
  productCode?: string;
  productType?: string;
  name?: string;
  description?: string;
  sku?: string;
  barcode?: string;
  uom?: string;
  categoryIds?: string;
  childrenIds?: string;
  childrenQuantities?: string;
  thumbnailUrl?: string;
  imageUrls?: string;
  note?: string;
  status?: string;
  createdOn?: Date | null;
  createdBy?: string;
  modifiedOn?: Date | null;
  modifiedBy?: string;
  prices?: string;
  variants?: string;
}
