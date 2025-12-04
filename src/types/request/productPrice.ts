import { BaseListRequest } from "./base";

export interface GetProductPriceRequest extends BaseListRequest {
    Currency?:string;
    ApplyFor?: string;
    Status?: string;
    startDateFrom?: string;
    startDateTo?: string;
}

export interface CreateProductPriceRequest {
    ProductId: string;
    Name: string;
    Category: string;
    ApplyOn: Date;
    Currency?: string;
    ApplyFor: string;
    UnitPriceBT: number;
    UnitPriceAT: number;
    TaxAmt: number;
    TaxRate: number;
    Note?: string;
    Status: string;
}
