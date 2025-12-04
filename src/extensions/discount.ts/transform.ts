import { Discount } from "../../types/response/discount";
import { Product } from "../../types/response/product";

export const transformDiscountResponse = (discount: any): Discount => {
    const product: Product | null = discount.ProductId ? {
      id: discount.ProductId.toString(),
      productCode: discount.ProductCode || "",
      name: discount.ProductName || ""
    } : null;

    return {
    id: discount.Id.toString(),
    name: discount.Name || "",
    product: product,
    discountType: discount.DiscountType || "",
    description: discount.Description || "",
    discountValue: Number(discount.DiscountValue) || 0,
    minQuantity: Number(discount.MinQuantity) || 0,
    validFrom: discount.ValidFrom,
    validTo: discount.ValidTo || null,
    status: discount.Status || "",
    note: discount.Note || "",
    createdBy: discount.CreatedBy || "",
    createdOn: discount.CreatedOn || new Date(),
    modifiedBy: discount.ModifiedBy || "",
    modifiedOn: discount.ModifiedOn || new Date(),
    usageCount: Number(discount.UsageCount) || 0,
  };
};