import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.config";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import { CreateDiscountRequest, GetAllDiscountsBaseRequest, UpdateDiscountRequest } from "../types/request/discount";
import { transformDiscountResponse } from "../extensions/discount.ts/transform";
import { Discount } from "../types/response/discount";
import { generateId } from "../utils/id.generator";
import { AppError } from "../utils/AppError";
import { findProductById, findProductByCode } from "./product.db-prisma";
import { DiscountImportRow } from "../types/request/discountExcel";

export const findAllDiscounts = async (req: GetAllDiscountsBaseRequest) => {
  const {
    pageNum = DEFAULT_PAGINATION,
    pageSize = DEFAULT_PAGINATION.pageSize,
    search,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirection,
    discountType,
    status,
    validFrom,
    validTo,
  } = req;

  let statusList: string[] | undefined = undefined;
  let discountTypeList: string[] | undefined = undefined;
  
  if (status) {
    statusList = status.split(",").map((s) => s.trim());
  }
  
  if (discountType) {
    discountTypeList = discountType.split(",").map((dt) => dt.trim());
  }

  const COLUMN_DB_MAP: Record<string, string> = {
    name: "d.\"Name\"",
    discountType: "d.\"DiscountType\"",
    discountValue: "d.\"DiscountValue\"",
    minQuantity: "d.\"MinQuantity\"",
    validFrom: "d.\"ValidFrom\"",
    validTo: "d.\"ValidTo\"",
    status: "d.\"Status\"",
    createdOn: "d.\"CreatedOn\"",
    modifiedOn: "d.\"ModifiedOn\"",
  };
  
  const safeSortBy = COLUMN_DB_MAP[sortBy] || "d.\"CreatedOn\"";
  const safeSortDirection = sortDirection?.toLowerCase() === "asc" ? "asc" : "desc";

  const safePageNum = Number(pageNum) || DEFAULT_PAGINATION.pageNum;
  const offset = (safePageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`d."Status" != '${STATUS.DELETED}'`];
  
  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(d."Name") LIKE LOWER('${term}') OR
      LOWER(d."Description") LIKE LOWER('${term}') OR
      LOWER(d."DiscountType") LIKE LOWER('${term}') OR
      LOWER(pr."Name") LIKE LOWER('${term}') OR
      LOWER(pr."ProductCode") LIKE LOWER('${term}')
    )`);
  }

  if (validFrom && validFrom.trim()) {
    whereConditions.push(`DATE(d."ValidFrom") >= '${validFrom.trim()}'`);
  }

  if (validTo && validTo.trim()) {
    whereConditions.push(`DATE(d."ValidTo") <= '${validTo.trim()}'`);
  }

  if (discountTypeList) {
    const discountTypes = discountTypeList.map((dt) => `'${dt}'`).join(", ");
    whereConditions.push(`d."DiscountType" IN (${discountTypes})`);
  } else if (typeof discountType === "string" && discountType.trim()) {
    whereConditions.push(`d."DiscountType" = '${discountType.trim()}'`);
  }

  if (statusList) {
    const statuses = statusList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`d."Status" IN (${statuses})`);
  } else if (typeof status === "string" && status.trim()) {
    whereConditions.push(`d."Status" = '${status.trim()}'`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const discountsRaw = await prisma.$queryRaw<
    {
      Id: bigint;
      Name: string | null;
      Description: string | null;
      ProductId: bigint | null;
      DiscountType: string | null;
      MinQuantity: number | null;
      DiscountValue: number | null;
      ValidFrom: Date | null;
      ValidTo: Date | null;
      Note: string | null;
      Status: string | null;
      CreatedOn: Date | null;
      CreatedBy: string | null;
      ModifiedOn: Date | null;
      ModifiedBy: string | null;
      ProductName: string | null;
      ProductCode: string | null;
      UsageCount: number | null;
    }[]
  >(Prisma.sql`
    SELECT 
      d."Id", d."Name", d."Description", d."ProductId", d."DiscountType",
      d."MinQuantity", d."DiscountValue", d."ValidFrom", d."ValidTo",
      d."Note", d."Status", d."CreatedOn", d."CreatedBy", d."ModifiedOn", d."ModifiedBy",
      pr."Name" as "ProductName", pr."ProductCode",
      COUNT(od."Id") as "UsageCount"
    FROM "sales"."discounts" d
    LEFT JOIN "sales"."products" pr ON d."ProductId" = pr."Id" AND pr."Status" = 'ACT'
    LEFT JOIN "sales"."order_detail" od 
      ON od."Status" != 'DEL'
      AND DATE(od."CreatedOn") BETWEEN DATE(d."ValidFrom") AND DATE(d."ValidTo")
      AND od."DiscountType" = 'DISCOUNT' AND od."DiscountId" = d."Id"
    ${Prisma.raw(whereClause)}
    GROUP BY d."Id", d."Name", d."Description", d."ProductId", d."DiscountType",
             d."MinQuantity", d."DiscountValue", d."ValidFrom", d."ValidTo",
             d."Note", d."Status", d."CreatedOn", d."CreatedBy", d."ModifiedOn", d."ModifiedBy",
             pr."Name", pr."ProductCode"
    ORDER BY ${Prisma.raw(safeSortBy)} ${Prisma.raw(safeSortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "sales"."discounts" d
    LEFT JOIN "sales"."products" pr ON d."ProductId" = pr."Id" AND pr."Status" = 'ACT'
    ${whereClause}
  `);

  const total = totalRaw?.[0]?.count || 0;

  const transformedDiscounts = discountsRaw.map((discount) => transformDiscountResponse({
    ...discount,
    UsageCount: discount.UsageCount || 0,
  }));

  return {
    pageNum,
    pageSize,
    total,
    data: transformedDiscounts,
  };
}

const getDiscountUsageCount = async (
  discountId: string,
  fromDate?: string | null,
  toDate?: string | null
): Promise<number> => {
  const jsonPattern = `"DiscountId": ${discountId}`;
  const createdOn: any = {};
  if (fromDate && fromDate.trim()) {
    createdOn.gte = new Date(fromDate.trim());
  }
  if (toDate && toDate.trim()) {
    const end = new Date(toDate.trim());
    end.setHours(23, 59, 59, 999);
    createdOn.lte = end;
  }

  const where: any = {
    Status: { not: STATUS.DELETED },
    Note: { contains: jsonPattern },
  };
  if (Object.keys(createdOn).length > 0) {
    where.CreatedOn = createdOn;
  }

  const count = await prisma.order_detail.count({ where });
  return count;
};

const isDiscountUsed = async (discountId: string): Promise<boolean> => {
  const discount = await prisma.discounts.findUnique({
    where: { Id: BigInt(discountId) },
    select: { ValidFrom: true, ValidTo: true, Status: true },
  });

  if (!discount || discount.Status === STATUS.DELETED) {
    return false;
  }

  const fromDate = discount.ValidFrom
    ? (discount.ValidFrom as Date).toISOString().slice(0, 10)
    : undefined;
  const toDate = discount.ValidTo
    ? (discount.ValidTo as Date).toISOString().slice(0, 10)
    : undefined;

  const count = await getDiscountUsageCount(discountId, fromDate, toDate);
  return count > 0;
};

const checkExistingDiscount = async (
  excludeId: string | undefined, 
  productId: string, 
  name: string, 
  discountValue: number, 
  discountType: string, 
  minQuantity: number
) => {
  const whereCondition: any = {
    ProductId: BigInt(productId),
    Name: name,
    DiscountValue: discountValue,
    DiscountType: discountType,
    MinQuantity: minQuantity,
    Status: { not: STATUS.DELETED }
  };

  if (excludeId) {
    whereCondition.Id = { not: BigInt(excludeId) };
  }

  const existingDiscount = await prisma.discounts.findFirst({
    where: whereCondition
  });

  if (existingDiscount) {
    throw AppError.badRequest(`Chiết khấu này đã tồn tại cho sản phẩm này với các thông tin đã cung cấp.`);
  }

  return existingDiscount;
}

export const validateDiscountDates = (validFrom: string, validTo?: string) => {
  const validFromDate = new Date(validFrom);
  
  if (validTo && validTo !== "Invalid Date") {
    const validToDate = new Date(validTo);
    
    if (validFromDate.getTime() === validToDate.getTime()) {
      throw AppError.badRequest("Ngày bắt đầu và ngày kết thúc không được giống nhau");
    }

    if (validToDate <= validFromDate) {
      throw AppError.badRequest("Ngày kết thúc phải lớn hơn ngày bắt đầu");
    }
  }
}

export const createDiscount = async (data: CreateDiscountRequest): Promise<Discount> => {
  await checkExistingDiscount(undefined, data.productId, data.name, data.discountValue, data.discountType, data.minQuantity);
  await validateDiscountDates(data.validFrom, data.validTo);
  const discount = await prisma.discounts.create({
    data: {
      Id: BigInt(generateId()),
      Name: data.name,
      Description: data.description,
      DiscountValue: data.discountValue,
      DiscountType: data.discountType,
      MinQuantity: data.minQuantity,
      Note: data.note,
      ProductId: BigInt(data.productId),
      ValidFrom: new Date(data.validFrom),
      ValidTo: data.validTo && data.validTo !== "Invalid Date" ? new Date(data.validTo) : null,
      Status: STATUS.PENDING,
      CreatedOn: new Date(),
      CreatedBy: data.createdBy,
    },
  });

  const product = await findProductById(data.productId);

  const transformed = transformDiscountResponse({
    ...discount,
    ProductName: product?.name || null,
    ProductCode: product?.productCode || null,
    UsageCount: 0,
  });

  return transformed;
};

export const updateDiscount = async (id: string, data: UpdateDiscountRequest): Promise<Discount> => {
  await checkExistingDiscount(id, data.productId, data.name, data.discountValue, data.discountType, data.minQuantity);
  await validateDiscountDates(data.validFrom, data.validTo);
  const isUsed = await isDiscountUsed(id);
  
  if (data.status === STATUS.ACTIVE && isUsed) {
    throw AppError.badRequest("Không thể cập nhật chiết khấu đã được sử dụng!");
  }
  
  const discount = await prisma.discounts.update({
    where: { Id: BigInt(id) },
    data: {
      Name: data.name,
      Description: data.description,
      DiscountValue: data.discountValue,
      DiscountType: data.discountType,
      MinQuantity: data.minQuantity,
      Note: data.note,
      ProductId: BigInt(data.productId),
      ValidFrom: new Date(data.validFrom),
      ValidTo: data.validTo && data.validTo !== "Invalid Date" ? new Date(data.validTo) : null,
      Status: STATUS.PENDING,
      ModifiedOn: new Date(),
      ModifiedBy: data.modifiedBy,
    },
  });

  const product = await findProductById(data.productId);
  const usageCount = await getDiscountUsageCount(id, data.validFrom, data.validTo);

  const transformed = transformDiscountResponse({
    ...discount,
    ProductName: product?.name || null,
    ProductCode: product?.productCode || null,
    UsageCount: usageCount,
  });

  return transformed;
};

export const bulkCreateDiscounts = async (discountsData: DiscountImportRow[]): Promise<Discount[]> => {
  const results: Discount[] = [];

  for (const data of discountsData) {
    try {
      const product = await findProductByCode(data.productCode.trim());
      if (!product) {
        throw AppError.badRequest(`Sản phẩm với mã "${data.productCode}" không tồn tại`);
      }

      await validateDiscountDates(data.validFrom, data.validTo);
      await checkExistingDiscount(
         undefined,
         product.id.toString(), 
         data.name, 
         data.discountValue, 
         data.discountType, 
         data.minQuantity
       );

      const discount = await prisma.discounts.create({
        data: {
          Id: BigInt(generateId()),
          Name: data.name.trim(),
          Description: data.description?.trim() || '',
          DiscountValue: data.discountValue,
          DiscountType: data.discountType,
          MinQuantity: data.minQuantity,
          Note: data.note?.trim() || '',
          ProductId: BigInt(product.id),
          ValidFrom: new Date(data.validFrom),
          ValidTo: data.validTo && data.validTo !== "Invalid Date" ? new Date(data.validTo) : null,
          Status: STATUS.PENDING,
          CreatedOn: new Date(),
          CreatedBy: data.createdBy,
        },
      });

      const transformed = transformDiscountResponse({
        ...discount,
        ProductName: product.name || null,
        ProductCode: product.productCode || null,
        UsageCount: 0,
      });

      results.push(transformed);

    } catch (error) {
      throw error;
    }
  }

  return results;
};

export const findDiscountById = async (id: string): Promise<Discount | null> => {
  const discount = await prisma.discounts.findUnique({
    where: { Id: BigInt(id) },
  });

  if (discount?.Status === STATUS.DELETED) {
    throw AppError.notFound("Chiết khấu không tồn tại");
  }

  if (!discount) return null;

  const fromDate = discount.ValidFrom ? (discount.ValidFrom as Date).toISOString().slice(0, 10) : undefined;
  const toDate = discount.ValidTo ? (discount.ValidTo as Date).toISOString().slice(0, 10) : undefined;
  const usageCount = await getDiscountUsageCount(id, fromDate, toDate);
  const product = await findProductById(discount.ProductId?.toString() || "");

  return transformDiscountResponse({
    ...discount,
    ProductName: product?.name || null,
    ProductCode: product?.productCode || null,
    UsageCount: usageCount,
  });
};

export const changeDiscountStatus = async (id: string, changedBy: string): Promise<Discount> => {
  const discount = await findDiscountById(id);
  
  if (!discount) {
    throw AppError.notFound("Chiết khấu không tồn tại");
  }

  let newStatus: string;
  
  if (discount.status === STATUS.PENDING) {
    newStatus = STATUS.ACTIVE;
  } else if (discount.status === STATUS.ACTIVE) {
    newStatus = STATUS.INACTIVE;
  } else if (discount.status === STATUS.INACTIVE) {
    newStatus = STATUS.ACTIVE;
  } else {
    throw AppError.badRequest("Trạng thái không hợp lệ");
  }
  
  const updatedDiscount = await prisma.discounts.update({
    where: { Id: BigInt(id) },
    data: {
      Status: newStatus,
      ModifiedOn: new Date(),
      ModifiedBy: changedBy,
    },
  });

  const fromDate2 = updatedDiscount.ValidFrom ? (updatedDiscount.ValidFrom as Date).toISOString().slice(0, 10) : undefined;
  const toDate2 = updatedDiscount.ValidTo ? (updatedDiscount.ValidTo as Date).toISOString().slice(0, 10) : undefined;
  const usageCount = await getDiscountUsageCount(id, fromDate2, toDate2);
  const product = await findProductById(updatedDiscount.ProductId?.toString() || "");
  
  return transformDiscountResponse({
    ...updatedDiscount,
    ProductName: product?.name || null,
    ProductCode: product?.productCode || null,
    UsageCount: usageCount,
  });
};

export const deleteDiscount = async (id: string, deletedBy: string): Promise<void> => {
  const discount = await findDiscountById(id);
  
  if (!discount) {
    throw AppError.notFound("Chiết khấu không tồn tại");
  }

  await prisma.discounts.update({
    where: { Id: BigInt(id) },
    data: {
      Status: STATUS.DELETED,
      ModifiedOn: new Date(),
      ModifiedBy: deletedBy,
    },
  });
};

