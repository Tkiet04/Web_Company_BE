import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { generateId } from "../utils/id.generator";
import { convertBigIntToString } from "../utils/bigint";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";
import { ProductVariantDbRow, ProductVariantItem } from "../types/response/productVariant";

const transform = (row: ProductVariantDbRow): ProductVariantItem => {
    const r = row as unknown as any;
    return {
        id: String(r.Id),
        productId: r.ProductId ? String(r.ProductId) : null,
        attribute: r.Attribute ?? null,
        value: r.Value ?? null,
        note: r.Note ?? null,
        status: r.Status ?? null,
        createdOn: r.CreatedOn ? new Date(r.CreatedOn).toISOString() : null,
        createdBy: r.CreatedBy ?? null,
        modifiedOn: r.ModifiedOn ? new Date(r.ModifiedOn).toISOString() : null,
        modifiedBy: r.ModifiedBy ?? null,
    };
};

export const list = async (params: {
    pageNum?: number;
    pageSize?: number;
    search?: string;
    productId?: string;
    status?: string;
    sortBy?: string;
    sortDirection?: typeof DEFAULT_PAGINATION.sortDirectionAsc | typeof DEFAULT_PAGINATION.sortDirectionDesc;
}): Promise<{ data: ProductVariantItem[]; total: number }> => {
    const {
        pageNum = DEFAULT_PAGINATION.pageNum,
        pageSize = DEFAULT_PAGINATION.pageSize,
        search,
        productId,
        status,
        sortBy = DEFAULT_PAGINATION.sortBy,
        sortDirection = DEFAULT_PAGINATION.sortDirection,
    } = params;

    const where: Prisma.product_variantWhereInput = {
        Status: { not: STATUS.DELETED },
        ...(status ? { Status: status } : {}),
        ...(productId ? { ProductId: BigInt(productId) } : {}),
        ...(search
            ? {
                  OR: [
                      { Attribute: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
                      { Value: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
                      { Note: { contains: search, mode: QUERY_CONSTANTS.insensitive } },
                  ],
              }
            : {}),
    };

    const [rows, total] = await Promise.all([
        prisma.product_variant.findMany({
            where,
            orderBy: { [sortBy as any]: sortDirection as any },
            skip: (pageNum - 1) * pageSize,
            take: pageSize,
        }),
        prisma.product_variant.count({ where }),
    ]);

    const data = rows.map((r) => transform(convertBigIntToString(r) as unknown as ProductVariantDbRow));
    return { data, total };
};

export const create = async (data: {
    productId?: string;
    attribute?: string;
    value?: string;
    note?: string;
    status?: string;
    createdBy: string;
}) => {
    const created = await prisma.product_variant.create({
        data: {
            Id: BigInt(generateId()),
            ProductId: data.productId ? BigInt(data.productId) : undefined,
            Attribute: data.attribute ?? undefined,
            Value: data.value ?? undefined,
            Note: data.note ?? undefined,
            Status: data.status ?? STATUS.ACTIVE,
            CreatedBy: data.createdBy,
            CreatedOn: new Date(),
        },
    });
    return transform(convertBigIntToString(created) as unknown as ProductVariantDbRow);
};

export const update = async (id: string, data: {
    productId?: string;
    attribute?: string;
    value?: string;
    note?: string;
    status?: string;
    modifiedBy: string;
}) => {
    const updated = await prisma.product_variant.update({
        where: { Id: BigInt(id) },
        data: {
            ProductId: data.productId ? BigInt(data.productId) : undefined,
            Attribute: data.attribute ?? undefined,
            Value: data.value ?? undefined,
            Note: data.note ?? undefined,
            Status: data.status ?? undefined,
            ModifiedBy: data.modifiedBy,
            ModifiedOn: new Date(),
        },
    });
    return transform(convertBigIntToString(updated) as unknown as ProductVariantDbRow);
};

export const getById = async (id: string) => {
    const row = await prisma.product_variant.findFirst({
        where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
    });
    return row ? transform(convertBigIntToString(row) as unknown as ProductVariantDbRow) : null;
};

export const findByProductAndAttribute = async (productId: string, attribute: string) => {
    const row = await prisma.product_variant.findFirst({
        where: {
            ProductId: BigInt(productId),
            Attribute: { equals: attribute, mode: QUERY_CONSTANTS.insensitive as any },
            Status: { not: STATUS.DELETED },
        },
    });
    return row ? transform(convertBigIntToString(row) as unknown as ProductVariantDbRow) : null;
};

export const getProductVariantsByProductId = async (productId: string): Promise<ProductVariantItem[]> => {
    const rows = await prisma.product_variant.findMany({
        where: {
            ProductId: BigInt(productId),
            Status: { not: STATUS.DELETED },
        },
        orderBy: { CreatedOn: 'desc' },
    });
    
    return rows.map((r) => transform(convertBigIntToString(r) as unknown as ProductVariantDbRow));
};

export const remove = async (id: string, actor: string) => {
    const updated = await prisma.product_variant.update({
        where: { Id: BigInt(id) },
        data: { Status: STATUS.DELETED, ModifiedBy: actor, ModifiedOn: new Date() },
    });
    return transform(convertBigIntToString(updated) as unknown as ProductVariantDbRow);
};


