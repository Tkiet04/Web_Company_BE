export type ProductExcelFormat = 'xlsx' | 'xlsm' | 'csv';

export type ProductImportViRow = Record<string, any>;

export interface ProductImportRow {
  id?: string;
  productCode?: string;
  productType?: string;
  name?: string;
  description?: string;
  sku?: string;
  barcode?: string;
  uom?: string;
  categoryIds?: string; // comma separated ids or names
  childrenIds?: string; // comma separated ids
  childrenQuantities?: string; // comma separated numbers
  thumbnailUrl?: string;
  imageUrls?: string;
  note?: string;
  status?: string;

  // JSON columns
  prices?: string; // JSON string containing array of price objects
  variants?: string; // JSON string containing array of variant objects
}

export interface ProductImportResult extends ProductImportRow {
  success: boolean;
  row: number;
  errors?: string[];
  id?: string;
}

export interface ProductExcelFileRequest {
  file: Express.Multer.File;
}

export interface ProductExcelExportRequest {
  format: ProductExcelFormat;
}

export type ProductExcelImportRequest = ProductImportRow;

