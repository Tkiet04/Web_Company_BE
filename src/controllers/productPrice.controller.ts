import { QueryRequest } from "../types/request/base";
import { GetProductPriceRequest, CreateProductPriceRequest } from "../types/request/productPrice";
import { GetAllProductPriceResponse, GetProductPriceByIdResponse, GetLatestProductPriceResponse, CreateProductPriceResponse } from "../types/response/productPrice";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as productPriceService from "../services/productPrice.service";
import { Response } from "express";
import { AuthWithBody } from "../types/request/base";

export const getAllProductPrice = catchAsyncErrorWithCode(
    async (req: QueryRequest<GetProductPriceRequest>, res: Response<GetAllProductPriceResponse>) => {
        const result = await productPriceService.getAllProductPrice(req);
        res.status(result.statusCode).json(result);
    },
    'GET_ALL_PRODUCT_PRICE_ERROR'
);

export const getProductPriceHistory = catchAsyncErrorWithCode(
    async (req: QueryRequest<GetProductPriceRequest>, res: Response<GetProductPriceByIdResponse>) => {
        const productId = req.params.productId;
        const result = await productPriceService.getProductPriceHistory(productId, req);
        res.status(result.statusCode).json(result);
    },
    'GET_PRODUCT_PRICE_HISTORY_ERROR'
);

export const getActiveProductPrice = catchAsyncErrorWithCode(
    async (req: QueryRequest<GetProductPriceRequest>, res: Response<GetProductPriceByIdResponse>) => {
        const productId = req.params.productId;
        const result = await productPriceService.getActiveProductPrice(productId, req);
        res.status(result.statusCode).json(result);
    },
    'GET_ACTIVE_PRODUCT_PRICE_ERROR'
);

export const getLatestProductPrice = catchAsyncErrorWithCode(
    async (req: QueryRequest<{ applyFor?: string }>, res: Response<GetLatestProductPriceResponse>) => {
        const productId = req.params.productId;
        const applyFor = req.query.applyFor;
        const result = await productPriceService.getLatestProductPrice(productId, applyFor);
        res.status(result.statusCode).json(result);
    },
    'GET_LATEST_PRODUCT_PRICE_ERROR'
);

export const createProductPrice = catchAsyncErrorWithCode(
    async (req: AuthWithBody<CreateProductPriceRequest>, res: Response<CreateProductPriceResponse>) => {
        const result = await productPriceService.createProductPrice(req);
        res.status(result.statusCode).json(result);
    },
    'CREATE_PRODUCT_PRICE_ERROR'
);
