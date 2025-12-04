import { ResponseHelper } from "../utils/response";
import { extractListQueryParams } from "../utils/parser";
import { AppError } from "../utils/AppError";
import {
  AuthenticatedRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import {
  ListProductVariantsRequest,
  CreateProductVariantRequest,
  UpdateProductVariantRequest,
} from "../types/request/productVariant";
import * as db from "../db/productVariant.db-prisma";

export const list = async (req: QueryRequest<ListProductVariantsRequest>) => {
  const { pagination, filters } =
    extractListQueryParams<ListProductVariantsRequest>(req.query);
  const { data, total } = await db.list({
    pageNum: pagination.pageNum,
    pageSize: pagination.pageSize,
    search: filters.search,
    productId: filters.productId,
    status: filters.status,
    sortBy: filters.sortBy,
    sortDirection: filters.sortDirection,
  });
  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy danh sách biến thể sản phẩm thành công"
  );
};

export const create = async (
  req: AuthenticatedRequest<{}, CreateProductVariantRequest>
) => {
  const { productId, attribute, value } = req.body;
  if (!productId) throw AppError.validation("productId là bắt buộc");
  if (!attribute) throw AppError.validation("attribute là bắt buộc");

  const dup = await db.findByProductAndAttribute(productId, attribute);
  if (dup) {
    const updated = await db.update(dup.id, {
      productId,
      attribute,
      value,
      note: req.body.note,
      status: req.body.status,
      modifiedBy: req.user.name,
    });
    return ResponseHelper.success(
      updated,
      "Ghi đè biến thể sản phẩm thành công",
      "PRODUCT_VARIANT_OVERWRITTEN"
    );
  }
  const item = await db.create({
    productId,
    attribute,
    value,
    note: req.body.note,
    status: req.body.status,
    createdBy: req.user.name,
  });
  return ResponseHelper.success(
    item,
    "Tạo biến thể sản phẩm thành công",
    "PRODUCT_VARIANT_CREATED",
    201
  );
};

export const update = async (
  req: AuthenticatedRequest<{ id: string }, UpdateProductVariantRequest>
) => {
  const { id } = req.params;
  const existing = await db.getById(id);
  if (!existing) throw AppError.notFound("Không tìm thấy biến thể sản phẩm");
  if (
    (req.body.productId || existing.productId) &&
    (req.body.attribute || existing.attribute)
  ) {
    const targetProductId =
      req.body.productId || (existing.productId as string);
    const targetAttribute =
      req.body.attribute || (existing.attribute as string);
    const dup = await db.findByProductAndAttribute(
      targetProductId,
      targetAttribute
    );
    if (dup && dup.id !== id) {
      const updated = await db.update(dup.id, {
        productId: targetProductId,
        attribute: targetAttribute,
        value: req.body.value,
        note: req.body.note,
        status: req.body.status,
        modifiedBy: req.user.name,
      });
      return ResponseHelper.success(
        updated,
        "Ghi đè biến thể sản phẩm thành công",
        "PRODUCT_VARIANT_OVERWRITTEN"
      );
    }
  }

  const item = await db.update(id, {
    productId: req.body.productId,
    attribute: req.body.attribute,
    value: req.body.value,
    note: req.body.note,
    status: req.body.status,
    modifiedBy: req.user.name,
  });
  return ResponseHelper.success(
    item,
    "Cập nhật biến thể sản phẩm thành công",
    "PRODUCT_VARIANT_UPDATED"
  );
};

export const getDetail = async (req: ParamsRequest<{ id: string }>) => {
  const { id } = req.params;
  const item = await db.getById(id);
  if (!item) throw AppError.notFound("Không tìm thấy biến thể sản phẩm");
  return ResponseHelper.success(
    item,
    "Lấy chi tiết biến thể sản phẩm thành công"
  );
};

export const remove = async (req: AuthenticatedRequest<{ id: string }, {}>) => {
  const { id } = req.params;
  const existing = await db.getById(id);
  if (!existing) throw AppError.notFound("Không tìm thấy biến thể sản phẩm");
  await db.remove(id, req.user.name);
  return ResponseHelper.success(
    null,
    "Xóa biến thể sản phẩm thành công",
    "PRODUCT_VARIANT_DELETED"
  );
};

export const getByProductId = async (
  productId: string,
  req: QueryRequest<ListProductVariantsRequest>
) => {
  const { pagination, filters } =
    extractListQueryParams<ListProductVariantsRequest>(req.query);
  const { data, total } = await db.list({
    pageNum: pagination.pageNum,
    pageSize: pagination.pageSize,
    search: filters.search,
    productId,
    status: filters.status,
    sortBy: filters.sortBy,
    sortDirection: filters.sortDirection,
  });
  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy danh sách biến thể theo sản phẩm thành công"
  );
};
