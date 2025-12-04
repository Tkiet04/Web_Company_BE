export interface BaseListRequest {
    pageNum?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    status?: string;
}

export interface ListProductVariantsRequest extends BaseListRequest {
    productId?: string;
}

export interface CreateProductVariantRequest {
    productId?: string;
    attribute?: string;
    value?: string;
    note?: string;
    status?: string;
}

export interface UpdateProductVariantRequest {
    productId?: string;
    attribute?: string;
    value?: string;
    note?: string;
    status?: string;
}


