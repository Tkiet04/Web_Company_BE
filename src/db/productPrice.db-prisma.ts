import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { GetProductPriceRequest } from "../types/request/productPrice";
import { ProductPrice, ProductPriceById } from "../types/response/productPrice";
import { generateId } from "../utils/id.generator";
import { DEFAULT_PAGINATION } from "../constant";

export const findAllProductPrice = async (
    req: GetProductPriceRequest
): Promise<{
    data: ProductPrice[];
    pageNum: number;
    pageSize: number;
    total: number;
}> => {
    const {
        pageNum =1,
        pageSize =10,
        search,
        sortBy = DEFAULT_PAGINATION.sortBy,
        sortDirection = DEFAULT_PAGINATION.sortDirectionDesc,
        status,
        Currency,
        startDateFrom,
        startDateTo,
    } = req;

    let statusList: string[] | undefined = undefined;
    if(status){
        statusList = status.split(',').map(s => s.trim());
    }

    const safeSortBy = sortBy || 'CreatedOn';
    const safeSortDirection = sortDirection || 'desc';
    const offset = (pageNum - 1) * pageSize;
    const limit = pageSize;

    const whereConditions: string[] = [`pp."Status" != 'DEL'`];
    
    if (search && search.trim()){
        const searchTerm = search.trim().replace(/'/g, "''");
        whereConditions.push(`(
            LOWER(p."Name") LIKE LOWER('%${searchTerm}%') OR
            LOWER(c."Name") LIKE LOWER('%${searchTerm}%') 
        )`);
    }

    if(statusList){
        const statuses = statusList.map(s => `'${s}'`).join(',');
        whereConditions.push(`pp."Status" IN (${statuses})`);
    } else if (typeof status === 'string' && status.trim()){
        whereConditions.push(`pp."Status" = '${status}'`);
    }

    if (Currency && Currency.trim()){
        if(Currency.includes(',')){
            const currencyList = Currency.split(',').map(s => s.trim()).filter(s => s.length > 0);
            const currencies = currencyList.map((s) => `'${s}'`).join(',');
            whereConditions.push(`pp."Currency" IN (${currencies})`);
        } else {
            whereConditions.push(`pp."Currency" = '${Currency.trim()}'`);
        }
    }

    if(startDateFrom && startDateFrom.trim()){
        whereConditions.push(`pp."AppliedOn" >= '${startDateFrom.trim()}'`);
    }

    if(startDateTo && startDateTo.trim()){
        whereConditions.push(`pp."AppliedOn" <= '${startDateTo.trim()}'`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const sortByMap: Record<string, string> = {
        Name: '"Name"',
        Category: '"Category"',
        ApplyOn: '"ApplyOn"',
        ApplyFor: '"ApplyFor"',
        CreatedOn: 'pp."CreatedOn"',
        Note: 'pp."Note"',
        Currency: 'pp."Currency"',
        Status: 'pp."Status"',
    };
    const orderByExpr = sortByMap[safeSortBy] ?? 'pp."CreatedOn"';

    const productPriceRaw = await prisma.$queryRaw<{
        Id: bigint;
        ProductId: bigint | null;
        Name: string | null;
        Category: string | null;
        ApplyOn: Date | null;
        Currency: string | null;
        ApplyFor: number | null;
        Note: string | null;
        Status: string | null;
        CreatedOn: Date | null;
    }[]
    >(Prisma.sql`
        SELECT
          pp."Id",
          pp."ProductId"          AS "ProductId",
          p."Name"                AS "Name",
          c."Name"                AS "Category",
          pp."AppliedOn"          AS "ApplyOn",
          pp."Currency",
          af."ApplyForCount"      AS "ApplyFor",
          pp."Note",
          pp."Status",
          pp."CreatedOn"
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products"   p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = ANY(p."CategoryId")
        LEFT JOIN (
          SELECT
            "ProductId",
            COUNT(DISTINCT NULLIF(TRIM("ApplyFor"), '')) AS "ApplyForCount"
          FROM "sales"."product_price"
          WHERE "Status" != 'DEL'
          GROUP BY "ProductId"
        ) af ON af."ProductId" = pp."ProductId"
        ${Prisma.raw(whereClause)}
        ORDER BY ${Prisma.raw(orderByExpr)} ${Prisma.raw(safeSortDirection)}
        LIMIT ${limit} OFFSET ${offset}
    `);

    const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
        SELECT COUNT(*)::int as count
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products"   p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = ANY(p."CategoryId")
        LEFT JOIN (
          SELECT
            "ProductId",
            COUNT(DISTINCT NULLIF(TRIM("ApplyFor"), '')) AS "ApplyForCount"
          FROM "sales"."product_price"
          WHERE "Status" != 'DEL'
          GROUP BY "ProductId"
        ) af ON af."ProductId" = pp."ProductId"
        ${whereClause}
    `);

    const total = totalRaw?.[0]?.count || 0;

    const data: ProductPrice[] = productPriceRaw.map((r) => ({
        Id: r.Id?.toString() ?? '',
        ProductId: r.ProductId?.toString() ?? '',
        Name: r.Name ?? '',
        Category: r.Category ?? '',
        ApplyOn: r.ApplyOn ?? new Date(0),
        Currency: r.Currency ?? undefined,
        ApplyFor: r.ApplyFor != null ? Number(r.ApplyFor as any) : 0,
        Note: r.Note ?? undefined,
        Status: r.Status ?? undefined,
        CreatedOn: r.CreatedOn ?? undefined,
    }));

    return { data, pageNum, pageSize, total };
};

export const findAllProductPriceHistory = async (
    productId: string,
    req: GetProductPriceRequest
): Promise<{
    data: ProductPriceById[];
    pageNum: number;
    pageSize: number;
    total: number;
}> => {
    const {
        pageNum = 1,
        pageSize = 10,
        search,
        sortBy = 'CreatedOn',
        sortDirection = 'desc',
        Currency,
        ApplyFor,
        Status,
        startDateFrom,
        startDateTo,
    } = req;

    const safeSortBy = sortBy || 'CreatedOn';
    const safeSortDirection = sortDirection || 'desc';
    const offset = (pageNum - 1) * pageSize;
    const limit = pageSize;

    const whereConditions: string[] = [`pp."Status" != 'DEL'`];

    const safeProductId = (productId || '').trim().replace(/'/g, "''");
    whereConditions.push(`pp."ProductId" = '${safeProductId}'`);

    if (search && search.trim()) {
        const searchTerm = search.trim().replace(/'/g, "''");
        whereConditions.push(`(
            LOWER(p."Name") LIKE LOWER('%${searchTerm}%') OR
            LOWER(c."Name") LIKE LOWER('%${searchTerm}%')
        )`);
    }

    if (Currency && Currency.trim()) {
        if (Currency.includes(',')) {
            const currencies = Currency
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0)
                .map(s => `'${s}'`)
                .join(',');
            whereConditions.push(`pp."Currency" IN (${currencies})`);
        } else {
            whereConditions.push(`pp."Currency" = '${Currency.trim()}'`);
        }
    }

    if (ApplyFor && ApplyFor.trim()) {
        if (ApplyFor.includes(',')) {
            const applyForList = ApplyFor
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0)
                .map(s => `'${s}'`)
                .join(',');
            whereConditions.push(`pp."ApplyFor" IN (${applyForList})`);
        } else {
            whereConditions.push(`pp."ApplyFor" = '${ApplyFor.trim()}'`);
        }
    }

    if (Status && Status.trim()) {
        if (Status.includes(',')) {
            const statusList = Status
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0)
                .map(s => `'${s}'`)
                .join(',');
            whereConditions.push(`pp."Status" IN (${statusList})`);
        } else {
            whereConditions.push(`pp."Status" = '${Status.trim()}'`);
        }
    }

    if (startDateFrom && startDateFrom.trim()) {
        whereConditions.push(`pp."AppliedOn" >= '${startDateFrom.trim()}'`);
    }

    if (startDateTo && startDateTo.trim()) {
        whereConditions.push(`pp."AppliedOn" <= '${startDateTo.trim()}'`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const sortByMap: Record<string, string> = {
        Name: 'p."Name"',
        Category: 'c."Name"',
        ApplyOn: 'pp."AppliedOn"',
        ApplyFor: 'pp."ApplyFor"',
        Currency: 'pp."Currency"',
        UnitPriceBT: 'pp."UnitPriceBT"',
        UnitPriceAT: 'pp."UnitPriceAT"',
        TaxAmt: 'pp."TaxAmt"',
        TaxRate: 'pp."TaxRate"',
        Status: 'pp."Status"',
        CreatedOn: 'pp."CreatedOn"',
    };
    const orderByExpr = sortByMap[safeSortBy] ?? 'pp."CreatedOn"';

    const rows = await prisma.$queryRaw<{
        Id: bigint;
        ProductId: bigint | null;
        Name: string | null;
        Category: string | null;
        ApplyOn: Date | null;
        Currency: string | null;
        ApplyFor: string | null;
        UnitPriceBT: number | null;
        UnitPriceAT: number | null;
        TaxAmt: number | null;
        TaxRate: number | null;
        Note: string | null;
        Status: string | null;
        CreatedOn: Date | null;
        CreatedBy: string | null;
    }[]>(Prisma.sql`
        SELECT
            pp."Id",
            pp."ProductId"          AS "ProductId",
            p."Name"                AS "Name",
            c."Name"                AS "Category",
            pp."AppliedOn"          AS "ApplyOn",
            pp."Currency",
            pp."ApplyFor"           AS "ApplyFor",
            pp."UnitPriceBT"        AS "UnitPriceBT",
            pp."UnitPriceAT"        AS "UnitPriceAT",
            pp."TaxAmt"             AS "TaxAmt",
            pp."TaxRate"            AS "TaxRate",
            pp."Note",
            pp."Status",
            pp."CreatedOn",
            pp."CreatedBy"
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products"   p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = p."CategoryId"[1]
        ${Prisma.raw(whereClause)}
        ORDER BY ${Prisma.raw(orderByExpr)} ${Prisma.raw(safeSortDirection)}
        LIMIT ${limit} OFFSET ${offset}
    `);

    const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
        SELECT COUNT(*)::int as count
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products"   p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = p."CategoryId"[1]
        ${whereClause}
    `);

    const total = totalRaw?.[0]?.count || 0;

    const data: ProductPriceById[] = rows.map(r => ({
        Id: r.Id?.toString() ?? '',
        ProductId: r.ProductId != null ? r.ProductId.toString() : '',
        Name: r.Name ?? '',
        Category: r.Category ?? '',
        ApplyOn: r.ApplyOn ?? new Date(0),
        Currency: r.Currency ?? undefined,
        ApplyFor: r.ApplyFor ?? '',
        UnitPriceBT: r.UnitPriceBT != null ? Number(r.UnitPriceBT) : 0,
        UnitPriceAT: r.UnitPriceAT != null ? Number(r.UnitPriceAT) : 0,
        TaxAmt: r.TaxAmt != null ? Number(r.TaxAmt) : 0,
        TaxRate: r.TaxRate != null ? Number(r.TaxRate) : 0,
        Note: r.Note ?? undefined,
        Status: r.Status ?? undefined,
        CreatedOn: r.CreatedOn ?? new Date(0),
        CreatedBy: r.CreatedBy ?? '',
    }));

    return { data, pageNum, pageSize, total };
};

export const findActiveProductPrice = async (
    productId: string,
    req: GetProductPriceRequest
): Promise<{
    data: ProductPriceById[];
    pageNum: number;
    pageSize: number;
    total: number;
}> => {
    const {
        pageNum = 1,
        pageSize = 10,
        search,
        sortBy = 'CreatedOn',
        sortDirection = 'desc',
        Currency,
        ApplyFor,
        startDateFrom,
        startDateTo,
    } = req;

    const safeSortBy = sortBy || 'CreatedOn';
    const safeSortDirection = sortDirection || 'desc';
    const offset = (pageNum - 1) * pageSize;
    const limit = pageSize;

    const whereConditions: string[] = [`pp."Status" = 'ACT'`];

    const safeProductId = (productId || '').trim().replace(/'/g, "''");
    whereConditions.push(`pp."ProductId" = '${safeProductId}'`);

    if (search && search.trim()) {
        const searchTerm = search.trim().replace(/'/g, "''");
        whereConditions.push(`(
            LOWER(p."Name") LIKE LOWER('%${searchTerm}%') OR
            LOWER(c."Name") LIKE LOWER('%${searchTerm}%')
        )`);
    }

    if (Currency && Currency.trim()) {
        if (Currency.includes(',')) {
            const currencies = Currency
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0)
                .map(s => `'${s}'`)
                .join(',');
            whereConditions.push(`pp."Currency" IN (${currencies})`);
        } else {
            whereConditions.push(`pp."Currency" = '${Currency.trim()}'`);
        }
    }

    if (ApplyFor && ApplyFor.trim()) {
        if (ApplyFor.includes(',')) {
            const applyForList = ApplyFor
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0)
                .map(s => `'${s}'`)
                .join(',');
            whereConditions.push(`pp."ApplyFor" IN (${applyForList})`);
        } else {
            whereConditions.push(`pp."ApplyFor" = '${ApplyFor.trim()}'`);
        }
    }

    if (startDateFrom && startDateFrom.trim()) {
        whereConditions.push(`pp."AppliedOn" >= '${startDateFrom.trim()}'`);
    }

    if (startDateTo && startDateTo.trim()) {
        whereConditions.push(`pp."AppliedOn" <= '${startDateTo.trim()}'`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const sortByMap: Record<string, string> = {
        Name: 'p."Name"',
        Category: 'c."Name"',
        ApplyOn: 'pp."AppliedOn"',
        ApplyFor: 'pp."ApplyFor"',
        Currency: 'pp."Currency"',
        UnitPriceBT: 'pp."UnitPriceBT"',
        UnitPriceAT: 'pp."UnitPriceAT"',
        TaxAmt: 'pp."TaxAmt"',
        TaxRate: 'pp."TaxRate"',
        Status: 'pp."Status"',
        CreatedOn: 'pp."CreatedOn"',
    };
    const orderByExpr = sortByMap[safeSortBy] ?? 'pp."CreatedOn"';

    const rows = await prisma.$queryRaw<{
        Id: bigint;
        ProductId: bigint | null;
        Name: string | null;
        Category: string | null;
        ApplyOn: Date | null;
        Currency: string | null;
        ApplyFor: string | null;
        UnitPriceBT: number | null;
        UnitPriceAT: number | null;
        TaxAmt: number | null;
        TaxRate: number | null;
        Note: string | null;
        Status: string | null;
        CreatedOn: Date | null;
        CreatedBy: string | null;
    }[]>(Prisma.sql`
        SELECT
            pp."Id",
            pp."ProductId"          AS "ProductId",
            p."Name"                AS "Name",
            c."Name"                AS "Category",
            pp."AppliedOn"          AS "ApplyOn",
            pp."Currency",
            pp."ApplyFor"           AS "ApplyFor",
            pp."UnitPriceBT"        AS "UnitPriceBT",
            pp."UnitPriceAT"        AS "UnitPriceAT",
            pp."TaxAmt"             AS "TaxAmt",
            pp."TaxRate"            AS "TaxRate",
            pp."Note",
            pp."Status",
            pp."CreatedOn",
            pp."CreatedBy"
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products"   p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = p."CategoryId"[1]
        ${Prisma.raw(whereClause)}
        ORDER BY ${Prisma.raw(orderByExpr)} ${Prisma.raw(safeSortDirection)}
        LIMIT ${limit} OFFSET ${offset}
    `);

    const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
        SELECT COUNT(*)::int as count
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products"   p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = p."CategoryId"[1]
        ${whereClause}
    `);

    const total = totalRaw?.[0]?.count || 0;

    const data: ProductPriceById[] = rows.map(r => ({
        Id: r.Id?.toString() ?? '',
        ProductId: r.ProductId != null ? r.ProductId.toString() : '',
        Name: r.Name ?? '',
        Category: r.Category ?? '',
        ApplyOn: r.ApplyOn ?? new Date(0),
        Currency: r.Currency ?? undefined,
        ApplyFor: r.ApplyFor ?? '',
        UnitPriceBT: r.UnitPriceBT != null ? Number(r.UnitPriceBT) : 0,
        UnitPriceAT: r.UnitPriceAT != null ? Number(r.UnitPriceAT) : 0,
        TaxAmt: r.TaxAmt != null ? Number(r.TaxAmt) : 0,
        TaxRate: r.TaxRate != null ? Number(r.TaxRate) : 0,
        Note: r.Note ?? undefined,
        Status: r.Status ?? undefined,
        CreatedOn: r.CreatedOn ?? new Date(0),
        CreatedBy: r.CreatedBy ?? '',
    }));

    return { data, pageNum, pageSize, total };
};

export const getLatestProductPrice = async (
    productId: string,
    applyFor?: string
): Promise<ProductPriceById | null> => {
    const whereConditions: string[] = [
        `pp."Status" = 'ACT'`,
        `pp."ProductId" = ${BigInt(productId)}`
    ];

    if (applyFor && applyFor.trim()) {
        whereConditions.push(`pp."ApplyFor" = '${applyFor.trim()}'`);
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const rows = await prisma.$queryRaw<{
        Id: bigint;
        ProductId: bigint | null;
        Name: string | null;
        Category: string | null;
        ApplyOn: Date | null;
        Currency: string | null;
        ApplyFor: string | null;
        UnitPriceBT: number | null;
        UnitPriceAT: number | null;
        TaxAmt: number | null;
        TaxRate: number | null;
        Note: string | null;
        Status: string | null;
        CreatedOn: Date | null;
        CreatedBy: string | null;
    }[]>(Prisma.sql`
        SELECT
            pp."Id",
            pp."ProductId",
            p."Name",
            c."Name" AS "Category",
            pp."AppliedOn" AS "ApplyOn",
            pp."Currency",
            pp."ApplyFor",
            pp."UnitPriceBT",
            pp."UnitPriceAT",
            pp."TaxAmt",
            pp."TaxRate",
            pp."Note",
            pp."Status",
            pp."CreatedOn",
            pp."CreatedBy"
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products" p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = p."CategoryId"[1]
        ${Prisma.raw(whereClause)}
        ORDER BY pp."CreatedOn" DESC
        LIMIT 1
    `);

    if (rows.length === 0) {
        return null;
    }

    const row = rows[0];
    return {
        Id: row.Id?.toString() ?? '',
        ProductId: row.ProductId != null ? row.ProductId.toString() : '',
        Name: row.Name ?? '',
        Category: row.Category ?? '',
        ApplyOn: row.ApplyOn ?? new Date(0),
        Currency: row.Currency ?? undefined,
        ApplyFor: row.ApplyFor ?? '',
        UnitPriceBT: row.UnitPriceBT != null ? Number(row.UnitPriceBT) : 0,
        UnitPriceAT: row.UnitPriceAT != null ? Number(row.UnitPriceAT) : 0,
        TaxAmt: row.TaxAmt != null ? Number(row.TaxAmt) : 0,
        TaxRate: row.TaxRate != null ? Number(row.TaxRate) : 0,
        Note: row.Note ?? undefined,
        Status: row.Status ?? undefined,
        CreatedOn: row.CreatedOn ?? new Date(0),
        CreatedBy: row.CreatedBy ?? '',
    };
};

export async function getProductPricesByProductId(productId: string): Promise<ProductPriceById[]> {
    const rows = await prisma.$queryRaw<{
        Id: bigint;
        ProductId: bigint | null;
        Name: string | null;
        Category: string | null;
        ApplyOn: Date | null;
        Currency: string | null;
        ApplyFor: string | null;
        UnitPriceBT: number | null;
        UnitPriceAT: number | null;
        TaxAmt: number | null;
        TaxRate: number | null;
        Note: string | null;
        Status: string | null;
        CreatedOn: Date | null;
        CreatedBy: string | null;
    }[]>(Prisma.sql`
        SELECT
            pp."Id",
            pp."ProductId",
            p."Name",
            c."Name" AS "Category",
            pp."AppliedOn" AS "ApplyOn",
            pp."Currency",
            pp."ApplyFor",
            pp."UnitPriceBT",
            pp."UnitPriceAT",
            pp."TaxAmt",
            pp."TaxRate",
            pp."Note",
            pp."Status",
            pp."CreatedOn",
            pp."CreatedBy"
        FROM "sales"."product_price" pp
        LEFT JOIN "sales"."products" p ON p."Id" = pp."ProductId"
        LEFT JOIN "sales"."categories" c ON c."Id" = p."CategoryId"[1]
        WHERE pp."ProductId" = ${BigInt(productId)} AND pp."Status" != 'DEL'
        ORDER BY pp."CreatedOn" DESC
    `);

    return rows.map(r => ({
        Id: r.Id?.toString() ?? '',
        ProductId: r.ProductId != null ? r.ProductId.toString() : '',
        Name: r.Name ?? '',
        Category: r.Category ?? '',
        ApplyOn: r.ApplyOn ?? new Date(0),
        Currency: r.Currency ?? undefined,
        ApplyFor: r.ApplyFor ?? '',
        UnitPriceBT: r.UnitPriceBT != null ? Number(r.UnitPriceBT) : 0,
        UnitPriceAT: r.UnitPriceAT != null ? Number(r.UnitPriceAT) : 0,
        TaxAmt: r.TaxAmt != null ? Number(r.TaxAmt) : 0,
        TaxRate: r.TaxRate != null ? Number(r.TaxRate) : 0,
        Note: r.Note ?? undefined,
        Status: r.Status ?? undefined,
        CreatedOn: r.CreatedOn ?? new Date(0),
        CreatedBy: r.CreatedBy ?? '',
    }));
}

export async function createProductPrice(
    data: {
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
        CreatedOn: Date;
        CreatedBy: string;
    }
): Promise<ProductPrice> {
    const id = generateId();
    
    await prisma.$executeRawUnsafe(`
        UPDATE "sales"."product_price" 
        SET "Status" = 'INA' 
        WHERE "ProductId" = ${BigInt(data.ProductId)} 
        AND "ApplyFor" = '${data.ApplyFor}' 
        AND "Status" = 'ACT'
    `);

    const newProductPrice = await prisma.product_price.create({
        data: {
            Id: BigInt(id),
            ProductId: BigInt(data.ProductId),
            AppliedOn: data.ApplyOn,
            UnitPriceBT: new Prisma.Decimal(data.UnitPriceBT),
            UnitPriceAT: new Prisma.Decimal(data.UnitPriceAT),
            TaxAmt: new Prisma.Decimal(data.TaxAmt),
            TaxRate: new Prisma.Decimal(data.TaxRate),
            Currency: data.Currency || 'VND',
            ApplyFor: data.ApplyFor,
            Note: data.Note,
            Status: data.Status,
            CreatedOn: data.CreatedOn,
            CreatedBy: data.CreatedBy,
        },
    });

    return {
        Id: newProductPrice.Id.toString(),
        ProductId: newProductPrice.ProductId?.toString() || '',
        Name: data.Name,
        Category: data.Category,
        ApplyOn: newProductPrice.AppliedOn || new Date(),
        Currency: newProductPrice.Currency || undefined,
        ApplyFor: 1,
        Note: newProductPrice.Note || undefined,
        Status: newProductPrice.Status || undefined,
        CreatedOn: newProductPrice.CreatedOn || undefined,
    };
}