import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { AuthenticatedRequest, ParamsRequest, QueryRequest } from "../types/request";
import { CreateProductVariantRequest, UpdateProductVariantRequest, ListProductVariantsRequest } from "../types/request/productVariant";
import * as service from "../services/productVariant.service";

export const list = catchAsyncErrorWithCode(
    async (req: QueryRequest<ListProductVariantsRequest>, res: Response) => {
        const result = await service.list(req);
        res.status(result.statusCode).json(result);
    },
    "FETCH_ERROR"
);

export const create = catchAsyncErrorWithCode(
    async (req: AuthenticatedRequest<{}, CreateProductVariantRequest>, res: Response) => {
        const result = await service.create(req);
        res.status(result.statusCode).json(result);
    },
    "CREATE_ERROR"
);

export const update = catchAsyncErrorWithCode(
    async (req: AuthenticatedRequest<{ id: string }, UpdateProductVariantRequest>, res: Response) => {
        const result = await service.update(req);
        res.status(result.statusCode).json(result);
    },
    "UPDATE_ERROR"
);

export const detail = catchAsyncErrorWithCode(
    async (req: ParamsRequest<{ id: string }>, res: Response) => {
        const result = await service.getDetail(req);
        res.status(result.statusCode).json(result);
    },
    "FETCH_ERROR"
);

export const remove = catchAsyncErrorWithCode(
    async (req: AuthenticatedRequest<{ id: string }, {}>, res: Response) => {
        const result = await service.remove(req);
        res.status(result.statusCode).json(result);
    },
    "DELETE_ERROR"
);

export const getByProductId = catchAsyncErrorWithCode(
    async (req: ParamsRequest<{ productId: string }>, res: Response) => {
        const { productId } = req.params as any;
        const result = await service.getByProductId(productId, req as any);
        res.status(result.statusCode).json(result);
    },
    "FETCH_ERROR"
);


