import { categoryDb } from "../db";
import prisma from "../config/prisma.config";
import { AppError } from "../utils/AppError";
import { ResponseHelper } from "../utils/response";
import { STATUS } from "../constant";
import type {
	AuthWithBody,
	AuthenticatedRequest,
	AuthWithParams,
    UpdateCategoryRequest,
    CreateCategoryRequest,
    GetCategoriesRequest,
    GetAllCategoriesRequest,
    QueryRequest,
} from "../types/request";
import { GetAllCategoriesResponse } from "../types/response/category";
import { extractListQueryParams } from "../utils/parser";

export async function createCategory(
	req: AuthWithBody<CreateCategoryRequest>
) {
	const { name, categoryCode, pid } = req.body;

	if (await categoryDb.findByCode(categoryCode)) {
		throw new AppError("Mã ngành hàng này đã tồn tại", 409);
	}
	if (await categoryDb.findByName(name)) {
		throw new AppError("Tên ngành hàng này đã tồn tại", 409);
	}

	let computedLevel = 1;
	if (pid) {
		const parent = await prisma.categories.findFirst({
			where: { Id: Number(pid), Status: { not: STATUS.DELETED } },
		});
		if (!parent) throw new AppError("Ngành hàng cha không tồn tại", 404);
		computedLevel = (parent.Level ?? 0) + 1;
	}

	const created = await categoryDb.create({
		...req.body,
		level: computedLevel,
		createdBy: req.user.name,
	});
	return ResponseHelper.success(created, "Tạo ngành hàng thành công", "CATEGORY_CREATED", 201);
}

export async function updateCategory(
	req: AuthenticatedRequest<{ id: string }, UpdateCategoryRequest>
) {
	const { id } = req.params;
	const { name, categoryCode, pid } = req.body;

	const current = await categoryDb.findById(id);
	if (!current) throw new AppError("Ngành hàng không tồn tại", 404);

	if (categoryCode && (await categoryDb.findByCodeExcludingId(categoryCode, id))) {
		throw new AppError("Mã ngành hàng này đã tồn tại", 409);
	}
	if (name && (await categoryDb.findByNameExcludingId(name, id))) {
		throw new AppError("Tên ngành hàng này đã tồn tại", 409);
	}

	let computedLevel = current.level ?? 1;
	if (pid) {
		if (pid === id) throw new AppError("Không thể chọn chính nó làm cha", 400);
		const parent = await prisma.categories.findFirst({
			where: { Id: Number(pid), Status: { not: STATUS.DELETED } },
		});
		if (!parent) throw AppError.badRequest("Ngành hàng cha không tồn tại");
		computedLevel = (parent.Level ?? 0) + 1;
	} else {
		computedLevel = 1;
	}

	const updated = await categoryDb.update(id, { ...req.body, level: computedLevel, modifiedBy: req.user.name });
	// Cascade INA to descendants if parent set to INA
	if (req.body.status === STATUS.INACTIVE) {
		await categoryDb.cascadeStatusToDescendants(id, STATUS.INACTIVE, req.user.name);
	}
	return ResponseHelper.success(updated, "Cập nhật ngành hàng thành công", "CATEGORY_UPDATED", 200);
}

export async function deleteCategory(req: AuthWithParams<{ id: string }>) {
	const { id } = req.params;
	const existing = await categoryDb.findById(id);
	if (!existing) throw new AppError("Ngành hàng không tồn tại", 404);
	await categoryDb.softDelete(id, req.user.name);
	// Cascade delete to descendants
	await categoryDb.cascadeStatusToDescendants(id, STATUS.DELETED, req.user.name);
	return ResponseHelper.success(null, "Xóa ngành hàng thành công", "CATEGORY_DELETED", 200);
}

export async function getCategoryById(req: AuthWithParams<{ id: string }>) {
	const { id } = req.params;
	const category = await categoryDb.findById(id);
	if (!category) throw new AppError("Ngành hàng không tồn tại", 404);
	return ResponseHelper.success(category, "Thông tin ngành hàng", "CATEGORY_DETAIL", 200);
}

export async function getCategories(
	req: QueryRequest<GetCategoriesRequest>
) {
	const list = await categoryDb.findAll({
		startDate: req.query.startDate,
		endDate: req.query.endDate,
		status: req.query.status,
        level: req.query.level,
	});
	return ResponseHelper.success(list, "Danh sách ngành hàng", "CATEGORY_LIST", 200);
}

export async function getAllCategories(
	req: QueryRequest<GetAllCategoriesRequest>
): Promise<GetAllCategoriesResponse> {
	try {
		const { pagination, filters } = extractListQueryParams(req.query);
		const { search, status, level, startDate, endDate } = filters;

		const { data, total } = await categoryDb.findAllCategoriesWithPagination({
			pageNum: pagination.pageNum,
			pageSize: pagination.pageSize,
			search,
			status,
			level,
			startDate,
			endDate,
			sortBy: filters.sortBy,
			sortDirection: filters.sortDirection,
		});

		return ResponseHelper.paginated(
			data,
			{ ...pagination, total },
			"Lấy danh sách ngành hàng thành công"
		);
	} catch (error) {
		console.error("[CategoryService] getAllCategories error:", error);
		throw AppError.internal(
			"GET_ALL_CATEGORIES_ERROR",
			"Không thể lấy danh sách ngành hàng"
		);
	}
}

export async function getLevel1() {
	const list = await categoryDb.findLevel1();
	return ResponseHelper.success(list, "Danh sách ngành hàng level 1", "CATEGORY_LEVEL1", 200);
}

export async function getChildren(req: AuthWithParams<{ id: string }>) {
	const list = await categoryDb.findChildren(req.params.id);
	return ResponseHelper.success(list, "Danh sách ngành hàng con", "CATEGORY_CHILDREN", 200);
}
