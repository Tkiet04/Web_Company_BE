import { BaseResponse } from "./base";

export interface  ProductPrice {
    Id: string;
    ProductId: string;
    Name: string;
    Category: string;
    ApplyOn: Date;
    Currency?: string;
    ApplyFor?: number;
    Note?: string;
    Status?: string;
    CreatedOn?: Date;
}

export interface ProductPriceById {
    Id: string;
    ProductId: string;
    Name: string;
    Category: string;
    ApplyOn: Date;
    Currency?: string;
    ApplyFor?: string;
    Note?: string;
    Status?: string;
    UnitPriceBT: number;
    UnitPriceAT: number;
    TaxAmt: number;
    TaxRate: number;
    CreatedOn: Date;
    CreatedBy: string;
}

export interface GetAllProductPriceResponse extends BaseResponse<ProductPrice[]> {};

export interface GetProductPriceByIdResponse extends BaseResponse<ProductPriceById[]> {};

export interface GetLatestProductPriceResponse extends BaseResponse<ProductPriceById> {};

export interface CreateProductPriceResponse extends BaseResponse<ProductPrice> {};
