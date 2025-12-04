import { QueryRequest } from "../types/request/base";
import { GetProductPriceRequest, CreateProductPriceRequest } from "../types/request/productPrice";
import { GetAllProductPriceResponse, GetProductPriceByIdResponse, GetLatestProductPriceResponse, CreateProductPriceResponse } from "../types/response/productPrice";
import { extractListQueryParams } from "../utils/parser";
import * as productPriceDb from "../db/productPrice.db-prisma";
import { ResponseHelper } from "../utils/response";
import { AuthWithBody } from "../types/request/base";

export const getAllProductPrice = async ( req: QueryRequest<GetProductPriceRequest>
): Promise<GetAllProductPriceResponse> => {
    const { pagination, filters } = extractListQueryParams(req.query);
    const { data, total } = await productPriceDb.findAllProductPrice({
        ...filters,
        ...pagination,
    });
    return ResponseHelper.paginated(
        data,
        { ...pagination, total },
        'Get all product price successfully'
    );
};

export const getProductPriceHistory = async (
    productId: string,
    req: QueryRequest<GetProductPriceRequest>
): Promise<GetProductPriceByIdResponse> => {
    const { pagination, filters } = extractListQueryParams(req.query);
    const { data, total } = await productPriceDb.findAllProductPriceHistory(productId, {
        ...filters,
        ...pagination,
    });
    return ResponseHelper.paginated(
        data,
        { ...pagination, total },
        'Get product price history successfully'
    );
};

export const getActiveProductPrice = async (
    productId: string,
    req: QueryRequest<GetProductPriceRequest>
): Promise<GetProductPriceByIdResponse> => {
    const { pagination, filters } = extractListQueryParams(req.query);
    const { data, total } = await productPriceDb.findActiveProductPrice(productId, {
        ...filters,
        ...pagination,
    });
    return ResponseHelper.paginated(
        data,
        { ...pagination, total },
        'Get active product price successfully'
    );
};

export const getLatestProductPrice = async (
    productId: string,
    applyFor?: string
): Promise<GetLatestProductPriceResponse> => {
    const result = await productPriceDb.getLatestProductPrice(productId, applyFor);
    
    if (!result) {
        return {
            succeeded: false,
            message: 'Product price not found',
            statusCode: 404,
            code: 'PRODUCT_PRICE_NOT_FOUND',
            data: null,
            errors: null
        } as GetLatestProductPriceResponse;
    }
    
    return ResponseHelper.success(
        result,
        'Get latest product price successfully'
    );
};

export const createProductPrice = async (
    req: AuthWithBody<CreateProductPriceRequest>
): Promise<CreateProductPriceResponse> => {
    const { body, user } = req;
    
    let taxAmt = body.TaxAmt;
    if (!taxAmt && body.TaxRate && body.UnitPriceBT) {
        taxAmt = body.TaxRate * body.UnitPriceBT;
    }
    
    let unitPriceAT = body.UnitPriceAT;
    if (!unitPriceAT && body.UnitPriceBT && taxAmt) {
        unitPriceAT = body.UnitPriceBT + taxAmt;
    }
    
    const productPriceData = {
        ...body,
        TaxAmt: taxAmt,
        UnitPriceAT: unitPriceAT,
        CreatedOn: new Date(),
        CreatedBy: user.name,
    };
    
    const result = await productPriceDb.createProductPrice(productPriceData);
    
    return ResponseHelper.success(
        result,
        'Product price created successfully',
        'PRODUCT_PRICE_CREATED',
        201
    );
};

