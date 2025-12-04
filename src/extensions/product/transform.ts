import { convertBigIntToString } from "../../utils/bigint";
import { ProductDbRow, ProductListItem } from "../../types/response";

export const transformProductForResponse = (product: ProductDbRow | null): ProductListItem | null => {
  if (!product) return null;
  
  const transformed = convertBigIntToString(product);
  
  return {
    id: transformed.Id.toString(),
    productCode: transformed.ProductCode,
    productType: transformed.ProductType,
    categoryId: transformed.CategoryId,
    childrenIds: transformed.ChildrenIds,
    childrenQuantities: transformed.ChildrenQuantities,
    priceId: transformed.PriceId,
    name: transformed.Name,
    description: transformed.Description,
    sku: transformed.SKU,
    barcode: transformed.Barcode,
    uom: transformed.UOM,
    note: transformed.Note,
    status: transformed.Status,
    createdOn: transformed.CreatedOn,
    createdBy: transformed.CreatedBy,
    modifiedOn: transformed.ModifiedOn,
    modifiedBy: transformed.ModifiedBy,
  };
};

export const transformProductListForResponse = (products: ProductDbRow[]): ProductListItem[] => {
  return products.map(transformProductForResponse).filter((p): p is ProductListItem => p !== null);
}; 