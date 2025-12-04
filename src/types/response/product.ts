import { BaseResponse, PageResponse } from "./base";
export interface Product {
  id: string;
  productCode: string;
  name: string;
}

export interface GetProductForSelect {
  Id: string;
  Name: string;
  Price: number;
  Currency: string;
}

export type GetProductForSelectResponse = BaseResponse<GetProductForSelect[]>;
export interface getAllProductsResponse extends PageResponse<Product> {}

export interface ProductDbRow {
  Id: bigint;
  ProductCode: string | null;
  ProductType: string | null;
  CategoryId: bigint[] | null;
  ChildrenIds: bigint[] | null;
  ChildrenQuantities: number[] | null;
  PriceId: bigint | null;
  Name: string | null;
  Description: string | null;
  SKU: string | null;
  Barcode: string | null;
  UOM: string | null;
  Note: string | null;
  Status: string | null;
  CreatedOn: Date | null;
  CreatedBy: string | null;
  ModifiedOn: Date | null;
  ModifiedBy: string | null;
}

export interface ProductImageDbRow {
  Id: bigint;
  ProductId: bigint | null;
  ThumbnailUrl: string | null;
  ImageUrl: string | null;
  OrderId: number | null;
  Note: string | null;
  Status: string | null;
  CreatedOn: Date | null;
  CreatedBy: string | null;
  ModifiedOn: Date | null;
  ModifiedBy: string | null;
}

export interface ProductListRow extends ProductDbRow {
  ThumbnailUrl: string | null;
  ImageUrl: string | null;
}

// API list item
export type ProductListItem = {
  id: string;
  productCode: string | null;
  productType: string | null;
  categoryId: bigint[] | null;
  childrenIds: bigint[] | null;
  childrenQuantities: number[] | null;
  priceId: bigint | null;
  name: string | null;
  description: string | null;
  sku: string | null;
  barcode: string | null;
  uom: string | null;
  note: string | null;
  status: string | null;
  createdOn: Date | null;
  createdBy: string | null;
  modifiedOn: Date | null;
  modifiedBy: string | null;
  thumbnailUrl?: string | null;
  imageUrls?: string[] | null;
};

export type GetProductsResponse = PageResponse<ProductListItem>;

export type ProductDetailResponse = BaseResponse<{
  product: any;
}>;

export type ProductCountGroupedByCategory = {
  categoryId: string;
  categoryName: string;
  productCount: number;
  totalValue: number;
};

export interface Product {
  id: string;
  productCode: string;
  name: string;
} 

export interface ProductWithUnitPrice {
  id: string;
  productCode: string | null;
  name: string | null;
  description: string | null;
  sku: string | null;
  barcode: string | null;
  uom: string | null;
  status: string | null;
  unitPriceAT: number | null;
  currency: string | null;
  thumbnailUrl: string | null;
}

export type GetProductsWithUnitPriceResponse = PageResponse<ProductWithUnitPrice>; 
