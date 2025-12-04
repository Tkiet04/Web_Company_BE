export const PRODUCT_TYPES = {
  PRODUCT: "PRODUCT",
  SERVICE: "SERVICE",
  COMBO: "COMBO",
} as const;

export const PRODUCT_STATUS = {
  ACTIVE: "ACT",
  INACTIVE: "INA",
  DELETED: "DEL",
} as const;

export const DEFAULT_PRODUCT_TYPE = PRODUCT_TYPES.PRODUCT;
export const DEFAULT_PRODUCT_STATUS = PRODUCT_STATUS.ACTIVE;

export const PRODUCT_SORT_FIELDS = {
  ID: "Id",
  NAME: "Name",
  PRODUCT_CODE: "ProductCode",
  SKU: "SKU",
  CREATED_ON: "CreatedOn",
  MODIFIED_ON: "ModifiedOn",
} as const;

export const PRODUCT_SEARCH_FIELDS = [
  "name",
  "productCode",
  "sku",
  "barcode",
  "description",
] as const;

export const DEFAULT_PRODUCT_THUMBNAIL_URL = "https://phf-minio.hiaivn.store/images/PhuHoaFreshLogo.png"; 