import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as service from "../services/category.service";
import type { AuthWithBody, AuthWithParams, AuthenticatedRequest } from "../types/request";
import type { CreateCategoryRequest, UpdateCategoryRequest, GetCategoriesRequest, GetAllCategoriesRequest } from "../types/request/category";
import type { QueryRequest } from "../types/request/base";

export const createCategory = catchAsyncErrorWithCode(
	async (req: AuthWithBody<CreateCategoryRequest>, res: Response) => {
		const result = await service.createCategory(req);
		res.status(result.statusCode).json(result);
	},
	"CREATE_ERROR"
);

export const updateCategory = catchAsyncErrorWithCode(
	async (
		req: AuthenticatedRequest<{ id: string }, UpdateCategoryRequest>,
		res: Response
	) => {
		const result = await service.updateCategory(req);
		res.status(result.statusCode).json(result);
	},
	"UPDATE_ERROR"
);

export const deleteCategory = catchAsyncErrorWithCode(
	async (req: AuthWithParams<{ id: string }>, res: Response) => {
		const result = await service.deleteCategory(req);
		res.status(result.statusCode).json(result);
	},
	"DELETE_ERROR"
);

export const getCategoryById = catchAsyncErrorWithCode(
	async (req: AuthWithParams<{ id: string }>, res: Response) => {
		const result = await service.getCategoryById(req);
		res.status(result.statusCode).json(result);
	},
	"FETCH_ERROR"
);

export const getCategories = catchAsyncErrorWithCode(
	async (
		req: QueryRequest<GetCategoriesRequest>,
		res: Response
	) => {
		const result = await service.getCategories(req);
		res.status(result.statusCode).json(result);
	},
	"FETCH_ERROR"
);

export const getAllCategories = catchAsyncErrorWithCode(
	async (
		req: QueryRequest<GetAllCategoriesRequest>,
		res: Response
	) => {
		const result = await service.getAllCategories(req);
		res.status(result.statusCode).json(result);
	},
	"FETCH_ERROR"
);

export const getLevel1 = catchAsyncErrorWithCode(
	async (_req, res: Response) => {
		const result = await service.getLevel1();
		res.status(result.statusCode).json(result);
	},
	"FETCH_ERROR"
);

export const getChildren = catchAsyncErrorWithCode(
	async (req: AuthWithParams<{ id: string }>, res: Response) => {
		const result = await service.getChildren(req);
		res.status(result.statusCode).json(result);
	},
	"FETCH_ERROR"
);


