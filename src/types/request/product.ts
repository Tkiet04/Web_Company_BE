import { BaseListRequest } from "./base";

export interface ListProductsRequest extends Omit<BaseListRequest, 'status'> {
  productType?: string | string[];
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  status?: string | string[];
};

export type CreateProductRequest = {
  productCode?: string;
  productType?: string;
  categoryId?: bigint[];
  childrenIds?: bigint[];
  childrenQuantities?: number[];
  priceId?: bigint;
  name: string;
  description?: string;
  sku?: string;
  barcode?: string;
  uom?: string;
  note?: string;
  status?: string;
  thumbnailFile?: Express.Multer.File;
  imageFiles?: Express.Multer.File[];
};

export type UpdateProductRequest = Partial<CreateProductRequest>;

export type GetUserProductsRequest = {
  pageNum?: number;
  pageSize?: number;
  search?: string;
  productType?: string | string[];
  categoryId?: string;
  status?: string | string[];
  sortBy?: string;
  sortDirection?: string;
}; 
