export const DISCOUNT_VALID_COLUMNS = [
    'id', 'name', 'productCode', 'productId', 'description', 
    'discountValue', 'discountType', 'minQuantity', 'note',
    'status','validFrom', 'validTo', 'createdOn', 'createdBy',
    'modifiedOn', 'modifiedBy', 'usageCount'
  ] as const;
export type DiscountValidColumn = typeof DISCOUNT_VALID_COLUMNS[number];
export const DISCOUNT_VALID_STATUSES = ['ACT', 'INA', 'PND'] as const;
export type DiscountValidStatus = typeof DISCOUNT_VALID_STATUSES[number];