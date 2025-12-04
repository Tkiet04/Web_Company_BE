import prisma from "../config/prisma.config";
import { STATUS, DEFAULT_PAGINATION, QUERY_CONSTANTS, DEFAULT_PRODUCT_THUMBNAIL_URL } from "../constant";
import { GetProductForSelect } from "../types/response/product";
import { Prisma } from "@prisma/client";
import { generateId } from "../utils/id.generator";
import { convertBigIntToString } from "../utils/bigint";
import { ProductDbRow, ProductImageDbRow, ProductListItem, ProductListRow } from "../types/response";

export type ProductCreateData = {
  productCode?: string;
  productType?: string;
  categoryId?: bigint[];
  childrenIds?: bigint[];
  childrenQuantities?: number[];
  priceId?: bigint;
  name: string;
  description?: string;
  sku?: string;
  barcode?: string;
  uom?: string;
  note?: string;
  createdBy: string;
  thumbnailUrl?: string;
  imageUrls?: string[];
  status?: string;
};

export type ProductUpdateData = Partial<
  Omit<ProductCreateData, "createdBy">
> & {
  modifiedBy: string;
};

const formatBraceUrls = (urls: string[] | undefined | null) => {
  if (!urls || urls.length === 0) return undefined;
  const top3 = urls.slice(0, 3);
  return top3.map((u) => `{ ${u} }`).join(" ");
};

const parseBraceUrls = (value?: string | null): string[] => {
  if (!value) return [];
  const regex = /\{\s*([^}]+?)\s*\}/g;
  const result: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(value)) !== null) {
    result.push(match[1]);
  }
  return result;
};

export const upsertProductImages = async (params: {
  productId: bigint;
  thumbnailUrl?: string;
  imageUrls?: string[];
  actor: string;
}): Promise<ProductImageDbRow> => {
  const existing = await prisma.product_image.findFirst({
    where: { ProductId: params.productId },
  });
  const data: Prisma.product_imageUncheckedCreateInput | Prisma.product_imageUncheckedUpdateInput = {
    ProductId: params.productId,
    ThumbnailUrl: params.thumbnailUrl ?? undefined,
    ImageUrl: formatBraceUrls(params.imageUrls) ?? undefined,
    Status: STATUS.ACTIVE,
    ModifiedBy: params.actor,
    ModifiedOn: new Date(),
  };

  if (!existing) {
    const created = await prisma.product_image.create({
      data: {
        ...(data as Prisma.product_imageUncheckedCreateInput),
        Id: BigInt(generateId()),
        CreatedBy: params.actor,
        CreatedOn: new Date(),
      },
    });
    return convertBigIntToString(created) as unknown as ProductImageDbRow;
  }
  const updated = await prisma.product_image.update({
    where: { Id: existing.Id },
    data: data as Prisma.product_imageUncheckedUpdateInput,
  });
  return convertBigIntToString(updated) as unknown as ProductImageDbRow;
};

export const getProductImages = async (productId: string): Promise<{ thumbnailUrl: string | null; imageUrls: string[] }> => {
  const row = await prisma.product_image.findFirst({
    where: { ProductId: BigInt(productId) },
  });
  if (!row) return { thumbnailUrl: DEFAULT_PRODUCT_THUMBNAIL_URL, imageUrls: [] };
  const parsed = convertBigIntToString(row) as unknown as ProductImageDbRow;
  return {
    thumbnailUrl: parsed.ThumbnailUrl || DEFAULT_PRODUCT_THUMBNAIL_URL,
    imageUrls: parseBraceUrls(parsed.ImageUrl ?? undefined),
  };
};

export const findAllProducts = async (params: {
  pageNum: number;
  pageSize: number;
  search?: string;
  productType?: string | string[];
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  status?: string | string[];
  sortBy?: string;
  sortDirection?: typeof DEFAULT_PAGINATION.sortDirectionDesc | typeof DEFAULT_PAGINATION.sortDirectionAsc;
}): Promise<{
  data: ProductListItem[];
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    productType,
    categoryId,
    startDate,
    endDate,
    status,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirection,
  } = params;

  const COLUMN_DB_MAP: Record<string, string> = {
    name: 'p."Name"',
    productCode: 'p."ProductCode"',
    productType: 'p."ProductType"',
    sku: 'p."SKU"',
    barcode: 'p."Barcode"',
    uom: 'p."UOM"',
    status: 'p."Status"',
    createdOn: 'p."CreatedOn"',
    modifiedOn: 'p."ModifiedOn"',
  };

  const safeSortBy = COLUMN_DB_MAP[sortBy] || 'p."CreatedOn"';
  const safeSortDirection =
    sortDirection?.toLowerCase() === DEFAULT_PAGINATION.sortDirectionAsc
      ? DEFAULT_PAGINATION.sortDirectionAsc
      : DEFAULT_PAGINATION.sortDirectionDesc;

  const safePageNum = Number(pageNum) || DEFAULT_PAGINATION.pageNum;
  const offset = (safePageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`p."Status" != '${STATUS.DELETED}'`];

  if (status) {
    if (Array.isArray(status)) {
      const statuses = status.map(s => `'${s.trim()}'`).filter(Boolean);
      if (statuses.length > 0) {
        whereConditions.push(`p."Status" IN (${statuses.join(',')})`);
      }
    } else if (typeof status === 'string' && status.trim()) {
      whereConditions.push(`p."Status" = '${status.trim()}'`);
    }
  }

  if (productType) {
    if (Array.isArray(productType)) {
      const types = productType.map(t => `'${t.trim()}'`).filter(Boolean);
      if (types.length > 0) {
        whereConditions.push(`p."ProductType" IN (${types.join(',')})`);
      }
    } else if (typeof productType === 'string' && productType.trim()) {
      whereConditions.push(`p."ProductType" = '${productType.trim()}'`);
    }
  }

  if (categoryId && categoryId.trim()) {
    whereConditions.push(`p."CategoryId" @> ARRAY[${categoryId.trim()}::bigint]`);
  }

  // Date range filter
  if (startDate && startDate.trim()) {
    try {
      const startDateObj = new Date(startDate.trim());
      if (!isNaN(startDateObj.getTime())) {
        const startUtc = new Date(Date.UTC(startDateObj.getUTCFullYear(), startDateObj.getUTCMonth(), startDateObj.getUTCDate(), 0, 0, 0, 0));
        whereConditions.push(`p."CreatedOn" >= TIMESTAMP '${startUtc.toISOString().replace('T',' ').replace('Z','')}'`);
      }
    } catch (e) {
      // Invalid date format, ignore
    }
  }

  if (endDate && endDate.trim()) {
    try {
      const endDateObj = new Date(endDate.trim());
      if (!isNaN(endDateObj.getTime())) {
        const endUtc = new Date(Date.UTC(endDateObj.getUTCFullYear(), endDateObj.getUTCMonth(), endDateObj.getUTCDate(), 23, 59, 59, 999));
        whereConditions.push(`p."CreatedOn" <= TIMESTAMP '${endUtc.toISOString().replace('T',' ').replace('Z','')}'`);
      }
    } catch (e) {
      // Invalid date format, ignore
    }
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(p."Name") LIKE LOWER('${term}') OR
      CAST(p."Id" AS TEXT) LIKE '${term}' OR
      LOWER(p."ProductCode") LIKE LOWER('${term}') OR
      LOWER(p."SKU") LIKE LOWER('${term}') OR
      LOWER(p."Barcode") LIKE LOWER('${term}') OR
      CAST(p."CreatedOn" AS TEXT) LIKE '${term}'
    )`);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(" AND ")}`
    : "";

  const rows = await prisma.$queryRaw<ProductListRow[]>(Prisma.sql`
    SELECT 
      p."Id", p."ProductCode", p."ProductType", p."CategoryId", p."ChildrenIds", 
      p."ChildrenQuantities", p."PriceId", p."Name", p."Description", p."SKU", 
      p."Barcode", p."UOM", p."Note", p."Status", p."CreatedOn", p."CreatedBy", 
      p."ModifiedOn", p."ModifiedBy",
      i."ThumbnailUrl", i."ImageUrl"
    FROM "sales"."products" p
    LEFT JOIN "sales"."product_image" i ON i."ProductId" = p."Id" AND i."Status" != ${STATUS.DELETED}
    ${Prisma.raw(whereClause)}
    ORDER BY p."${Prisma.raw(sortBy)}" ${Prisma.raw(sortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(
    `SELECT COUNT(*)::int as count FROM "sales"."products" p ${whereClause}`
  );
  const total = totalRaw?.[0]?.count || 0;

  return {
    data: convertProductResponse(rows.map(convertBigIntToString as (v: ProductListRow) => any)).map((item, idx) => {
      const row = rows[idx] as unknown as ProductListRow;
      const rowStr = convertBigIntToString(row) as unknown as ProductListRow;
      return {
        ...item,
        thumbnailUrl: rowStr.ThumbnailUrl || DEFAULT_PRODUCT_THUMBNAIL_URL,
        imageUrls: parseBraceUrls(rowStr.ImageUrl ?? undefined),
      };
    }),
    total,
  };
};

export const convertProductResponse = (products: ProductDbRow[]): ProductListItem[] => {
  return products.map((product) => {
    const row = product as unknown as any;
    return {
      id: row.Id,
      productCode: row.ProductCode,
      productType: row.ProductType,
      categoryId: row.CategoryId,
      childrenIds: row.ChildrenIds,
      childrenQuantities: row.ChildrenQuantities,
      priceId: row.PriceId,
      name: row.Name,
      description: row.Description,
      sku: row.SKU,
      barcode: row.Barcode,
      uom: row.UOM,
      note: row.Note,
      status: row.Status,
      createdOn: row.CreatedOn,
      createdBy: row.CreatedBy,
      modifiedOn: row.ModifiedOn,
      modifiedBy: row.ModifiedBy,
    } as ProductListItem;
  });
};

export const findProductById = async (id: string): Promise<(ProductListItem & { thumbnailUrl: string | null; imageUrls: string[] }) | null> => {
  const product = await prisma.products.findFirst({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });
  if (!product) return null;
  const core = transformProduct(convertBigIntToString(product) as unknown as ProductDbRow);
  const images = await getProductImages(id);
  return { ...core, thumbnailUrl: images.thumbnailUrl, imageUrls: images.imageUrls };
};

export const findProductByCode = async (productCode: string): Promise<(ProductListItem & { thumbnailUrl: string | null; imageUrls: string[] }) | null> => {
  const product = await prisma.products.findFirst({
    where: { ProductCode: productCode, Status: { not: STATUS.DELETED } },
  });
  if (!product) return null;
  const core = transformProduct(convertBigIntToString(product) as unknown as ProductDbRow);
  const images = await getProductImages(product.Id.toString());
  return { ...core, thumbnailUrl: images.thumbnailUrl, imageUrls: images.imageUrls };
};

const transformProduct = (product: ProductDbRow): ProductListItem => {
  const row = product as unknown as any;
  return {
    id: row.Id,
    productCode: row.ProductCode,
    productType: row.ProductType,
    categoryId: row.CategoryId,
    childrenIds: row.ChildrenIds,
    childrenQuantities: row.ChildrenQuantities,
    priceId: row.PriceId,
    name: row.Name,
    description: row.Description,
    sku: row.SKU,
    barcode: row.Barcode,
    uom: row.UOM,
    note: row.Note,
    status: row.Status,
    createdOn: row.CreatedOn,
    createdBy: row.CreatedBy,
    modifiedOn: row.ModifiedOn,
    modifiedBy: row.ModifiedBy,
  };
};

export const findByProductCode = async (productCode: string) => {
  const row = await prisma.products.findFirst({
    where: {
      ProductCode: { equals: productCode, mode: QUERY_CONSTANTS.insensitive },
      Status: { not: STATUS.DELETED },
    },
  });
  return row ? convertBigIntToString(row) : null;
};

export const findByBarcode = async (barcode: string) => {
  const row = await prisma.products.findFirst({
    where: {
      Barcode: { equals: barcode, mode: QUERY_CONSTANTS.insensitive },
      Status: { not: STATUS.DELETED },
    },
  });
  return row ? convertBigIntToString(row) : null;
};

export const findBySKU = async (sku: string) => {
  const row = await prisma.products.findFirst({
    where: {
      SKU: { equals: sku, mode: QUERY_CONSTANTS.insensitive },
      Status: { not: STATUS.DELETED },
    },
  });
  return row ? convertBigIntToString(row) : null;
};

export const createProduct = async (data: ProductCreateData) => {
  const created = await prisma.products.create({
    data: {
      Id: BigInt(generateId()),
      ProductCode: data.productCode ?? undefined,
      ProductType: data.productType ?? "PRODUCT",
      CategoryId: data.categoryId ?? undefined,
      ChildrenIds: data.childrenIds ?? undefined,
      ChildrenQuantities: data.childrenQuantities?.map(q => new Prisma.Decimal(q)) ?? undefined,
      PriceId: data.priceId ?? undefined,
      Name: data.name,
      Description: data.description ?? undefined,
      SKU: data.sku ?? undefined,
      Barcode: data.barcode ?? undefined,
      UOM: data.uom ?? undefined,
      Note: data.note ?? undefined,
      Status: data.status ?? STATUS.ACTIVE,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
    },
  });
  const createdStr = convertBigIntToString(created) as unknown as ProductDbRow;
  
  if (data.thumbnailUrl || (data.imageUrls && data.imageUrls.length)) {
    await upsertProductImages({
      productId: created.Id,
      thumbnailUrl: data.thumbnailUrl,
      imageUrls: data.imageUrls,
      actor: data.createdBy,
    });
  }
  
  const productWithImages = await findProductById(created.Id.toString());
  return productWithImages || createdStr;
};

export const updateProduct = async (id: string, data: ProductUpdateData) => {
  const updated = await prisma.products.update({
    where: { Id: BigInt(id) },
    data: {
      ProductCode: data.productCode ?? undefined,
      ProductType: data.productType ?? undefined,
      CategoryId: data.categoryId ?? undefined,
      ChildrenIds: data.childrenIds ?? undefined,
      ChildrenQuantities: data.childrenQuantities?.map(q => new Prisma.Decimal(q)) ?? undefined,
      PriceId: data.priceId ?? undefined,
      Name: data.name ?? undefined,
      Description: data.description ?? undefined,
      SKU: data.sku ?? undefined,
      Barcode: data.barcode ?? undefined,
      UOM: data.uom ?? undefined,
      Note: data.note ?? undefined,
      Status: data.status ?? undefined,
      ModifiedBy: data.modifiedBy,
      ModifiedOn: new Date(),
    },
  });
  const updatedStr = convertBigIntToString(updated) as unknown as ProductDbRow;
  
  if (data.thumbnailUrl !== undefined || (data.imageUrls && data.imageUrls.length >= 0)) {
    await upsertProductImages({
      productId: updated.Id,
      thumbnailUrl: data.thumbnailUrl,
      imageUrls: data.imageUrls,
      actor: data.modifiedBy,
    });
  }
  
  const productWithImages = await findProductById(id);
  return productWithImages || updatedStr;
};

export const deleteProduct = async (id: string, deletedBy: string) => {
  const deleted = await prisma.products.update({
    where: { Id: BigInt(id) },
    data: {
      Status: STATUS.DELETED,
      ModifiedBy: deletedBy,
      ModifiedOn: new Date(),
    },
  });
  return convertBigIntToString(deleted) as unknown as ProductDbRow;
};

export const getProductCountGroupedByCategory = async (params: {
  pageNum: number;
  pageSize: number;
  search?: string;
  status?: string | string[];
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}): Promise<{
  data: { categoryId: string; categoryName: string; productCount: number; totalValue: number }[];
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    status,
    sortBy = "productCount",
    sortDirection = "desc",
  } = params;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`p."Status" != '${STATUS.DELETED}'`];

  if (status) {
    if (Array.isArray(status)) {
      const statuses = status.map(s => `'${s.trim()}'`).filter(Boolean);
      if (statuses.length > 0) {
        whereConditions.push(`p."Status" IN (${statuses.join(',')})`);
      }
    } else if (typeof status === 'string' && status.trim()) {
      whereConditions.push(`p."Status" = '${status.trim()}'`);
    }
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(p."Name") LIKE LOWER('${term}') OR
      LOWER(p."ProductCode") LIKE LOWER('${term}')
    )`);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(" AND ")}`
    : "";

  const allowedSortColumns = new Set(["categoryId", "categoryName", "productCount", "totalValue"]);
  const sortColumn = allowedSortColumns.has(sortBy) ? sortBy : "productCount";
  const sortDir = sortDirection === "asc" ? "asc" : "desc";

  const rows = await prisma.$queryRawUnsafe<{
    categoryId: string;
    categoryName: string;
    productCount: number;
    totalValue: string;
  }[]>(`
    SELECT 
      COALESCE(p."CategoryId"[1]::text, 'Uncategorized') as "categoryId",
      COALESCE(p."CategoryId"[1]::text, 'Uncategorized') as "categoryName",
      COUNT(*)::int as "productCount",
      COALESCE(SUM(COALESCE(pr."UnitPriceAT", 0)), 0)::text as "totalValue"
    FROM "sales"."products" p
    LEFT JOIN "sales"."product_price" pr ON p."PriceId" = pr."Id"
    ${whereClause}
    GROUP BY p."CategoryId"[1]
    ORDER BY "${sortColumn}" ${sortDir}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(DISTINCT p."CategoryId"[1])::int as count 
    FROM "sales"."products" p 
    ${whereClause}
  `);
  const total = totalRaw?.[0]?.count || 0;

  return {
    data: rows.map(row => ({
      ...row,
      totalValue: parseFloat(row.totalValue),
    })),
    total,
  };
}; 

export const findAllProductsWithUnitPrice = async (params: {
  pageNum: number;
  pageSize: number;
  search?: string;
  status?: string | string[];
  applyFor?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}): Promise<{
  data: any[];
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    status,
    applyFor,
    sortBy = "createdOn",
    sortDirection = "desc",
  } = params;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`p."Status" != '${STATUS.DELETED}'`];

  if (status) {
    if (Array.isArray(status)) {
      const statuses = status.map(s => `'${s.trim()}'`).filter(Boolean);
      if (statuses.length > 0) {
        whereConditions.push(`p."Status" IN (${statuses.join(',')})`);
      }
    } else if (typeof status === 'string' && status.trim()) {
      whereConditions.push(`p."Status" = '${status.trim()}'`);
    }
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(p."Name") LIKE LOWER('${term}') OR
      LOWER(p."ProductCode") LIKE LOWER('${term}')
    )`);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(" AND ")}`
    : "";

  const sortColumnMap: Record<string, string> = {
    "id": "Id",
    "productCode": "ProductCode", 
    "name": "Name",
    "status": "Status",
    "createdOn": "CreatedOn",
    "modifiedOn": "ModifiedOn"
  };
  
  const allowedSortColumns = new Set([
    "id", "productCode", "name", "status", "createdOn", "modifiedOn"
  ]);
  const sortColumn = allowedSortColumns.has(sortBy) ? sortBy : "createdOn";
  const sortDir = sortDirection === "asc" ? "asc" : "desc";
  const dbSortColumn = sortColumnMap[sortColumn];

  let priceFilter = "";
  if (applyFor && applyFor.trim()) {
    priceFilter = `AND pr2."ApplyFor" = '${applyFor.trim()}'`;
  }

  const rows = await prisma.$queryRawUnsafe<any[]>(`
    SELECT 
      p."Id"::text as "id",
      p."ProductCode" as "productCode",
      p."Name" as "name",
      p."Description" as "description",
      p."SKU" as "sku",
      p."Barcode" as "barcode",
      p."UOM" as "uom",
      p."Status" as "status",
      pr."UnitPriceAT" as "unitPriceAT",
      pr."Currency" as "currency",
      pi."ThumbnailUrl" as "thumbnailUrl"
    FROM "sales"."products" p
    LEFT JOIN (
      SELECT DISTINCT ON (pr2."ProductId") 
        pr2."ProductId",
        pr2."UnitPriceAT",
        pr2."Currency",
        pr2."ApplyFor"
      FROM "sales"."product_price" pr2 
      WHERE pr2."Status" = 'ACT' ${priceFilter}
      ORDER BY pr2."ProductId", pr2."CreatedOn" DESC
    ) pr ON p."Id" = pr."ProductId"
    LEFT JOIN "sales"."product_image" pi ON p."Id" = pi."ProductId" AND pi."Status" = 'ACT'
    ${whereClause}
    ORDER BY p."${dbSortColumn}" ${sortDir}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count 
    FROM "sales"."products" p 
    ${whereClause}
  `);
  const total = totalRaw?.[0]?.count || 0;

  return {
    data: rows,
    total,
  };
};

export const getProductsForSelect = async (name?: string) => {
  return await prisma.$queryRawUnsafe<GetProductForSelect[]>(`
    SELECT 
      p."Id",
      p."Name",
      pp."UnitPriceAT" AS "Price",
      pp."Currency"
    FROM "sales"."products" p
    LEFT JOIN "sales"."product_price" pp 
      ON pp."ProductId" = p."Id"
     AND pp."Status" = '${STATUS.ACTIVE}'
    WHERE p."Status" != '${STATUS.DELETED}'
      AND p."ProductType" != 'SERVICE'
      ${name ? `AND p."Name" ILIKE '%${name}%'` : ""}
    ORDER BY p."CreatedOn" DESC
    ${name ? "" : "LIMIT 15"}
  `);
};
