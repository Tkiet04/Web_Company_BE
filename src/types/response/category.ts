import { BaseResponse, PageResponse } from "./base";

export interface Category {
	id: string;
	name: string;
	categoryCode: string;
	pid?: string;
	description?: string;
	note?: string;
	level?: number;
	status: string;
	createdBy?: string;
	createdOn?: string;
	modifiedBy?: string;
	modifiedOn?: string;
}

export type CategoryListResponse = BaseResponse<Category[]>;
export type CategoryResponse = BaseResponse<Category>;
export type GetAllCategoriesResponse = PageResponse<Category>;


