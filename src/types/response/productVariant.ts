export interface ProductVariantDbRow {
    Id: bigint | string;
    ProductId: bigint | string | null;
    Attribute: string | null;
    Value: string | null;
    Note: string | null;
    Status: string | null;
    CreatedOn: Date | string | null;
    CreatedBy: string | null;
    ModifiedOn: Date | string | null;
    ModifiedBy: string | null;
}

export interface ProductVariantItem {
    id: string;
    productId: string | null;
    attribute: string | null;
    value: string | null;
    note: string | null;
    status: string | null;
    createdOn: string | null;
    createdBy: string | null;
    modifiedOn: string | null;
    modifiedBy: string | null;
}


