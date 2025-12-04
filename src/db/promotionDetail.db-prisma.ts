import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.config";
import { STATUS } from "../constant";
import {
  GetPromotionDetailRequest,
  PromotionDetailBody,
} from "../types/request/promotionDetail";
import { PromotionDetail } from "../types/response/promotionDetail";
import { transformPromotionDetailResponse } from "../extensions/promotion-detail/transformPromotionDetailResponse";

export const getPromotionDetail = async (req: GetPromotionDetailRequest) => {
  const { pageNum = 1, pageSize = 10, id } = req;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`pd."Status" != '${STATUS.DELETED}'`];
  whereConditions.push(`pd."PromotionId" = ${id}`);

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const positionDetailRaw = await prisma.$queryRaw<PromotionDetail[]>`
  SELECT 
    pd."Id", 
    pd."Price", 
    pd."Status", 
    pd."CreatedBy", 
    pd."CreatedOn", 
    pd."Note",
    pd."Quantity",
    pr."Name" AS "ProductName",
    pp."Currency" AS "Currency"
  FROM "sales"."promotion_detail" pd
  LEFT JOIN "sales"."products" pr
    ON pd."ProductId" = pr."Id"
  LEFT JOIN "sales"."product_price" pp 
    ON pp."ProductId" = pd."ProductId"
  ${Prisma.raw(whereClause)}
  GROUP BY  
    pd."Id", 
    pd."Price", 
    pd."Status", 
    pd."CreatedBy", 
    pd."CreatedOn", 
    pd."Note",
    pr."Name",
    pd."Quantity",
    pp."Currency"
  ORDER BY pd."CreatedOn" DESC
  LIMIT ${limit} OFFSET ${offset};
`;

  const totalRaw = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*) as count
    FROM "sales"."promotion_detail" pd
    ${Prisma.raw(whereClause)}
  `;

  const total = Number(totalRaw?.[0]?.count || 0);
  const data: PromotionDetail[] = positionDetailRaw.map(
    transformPromotionDetailResponse
  );

  return {
    data,
    pageNum,
    pageSize,
    total,
  };
};

export const findPromotionDetailById = async (id: string) => {
  return await prisma.promotion_detail.findUnique({
    where: {
      Id: BigInt(id),
      Status: { not: STATUS.DELETED },
    },
  });
};

export const detelePromotionDetail = async (id: string, modifiedBy: string) => {
  return await prisma.promotion_detail.update({
    where: {
      Id: BigInt(id),
    },
    data: {
      Status: STATUS.DELETED,
      ModifiedBy: modifiedBy,
    },
  });
};

export const findPromotionDetail = async (
  productId: string,
  promotionId: string
) => {
  return await prisma.promotion_detail.findFirst({
    where: {
      ProductId: BigInt(productId),
      PromotionId: BigInt(promotionId),
    },
  });
};

export const updatePromotionDetail = async (
  id: bigint,
  data: PromotionDetailBody,
  createdBy: string
) => {
  const updated = await prisma.promotion_detail.update({
    where: {
      Id: BigInt(id),
    },
    data: {
      Quantity: data.Quantity,
      Price: data.Price,
      Note: data.Note,
      Status: STATUS.ACTIVE,
      CreatedBy: createdBy,
      CreatedOn: new Date(),
      ModifiedBy: null,
      ModifiedOn: null,
      IsProduct: data.IsProduct,
    },
  });

  const promotionDetail = await prisma.$queryRawUnsafe<any[]>(`
    SELECT 
      pd."Id", 
      pd."Price", 
      pd."Status", 
      pd."CreatedBy", 
      pd."CreatedOn", 
      pd."Note",
      pd."Quantity",
      pr."Name" AS "ProductName"
    FROM "sales"."promotion_detail" pd
    LEFT JOIN "sales"."products" pr
      ON pd."ProductId" = pr."Id"
    WHERE pd."Id" = ${id}::bigint
    LIMIT 1
  `);

  if (!promotionDetail || promotionDetail.length === 0) {
    return null;
  }

  return transformPromotionDetailResponse(promotionDetail[0]);
};

export const findAllByPromotionId = async (id: string) => {
  return await prisma.promotion_detail.findMany({
    where: {
      PromotionId: BigInt(id),
    },
  });
};

export const createPromotionDetail = async (
  id: string,
  data: PromotionDetailBody,
  createdBy: string
) => {
  const created = await prisma.promotion_detail.create({
    data: {
      Id: BigInt(id),
      PromotionId: BigInt(data.PromotionId!),
      ProductId: BigInt(data.ProductId!),
      Quantity: data.Quantity,
      Price: data.Price,
      Note: data.Note,
      Status: STATUS.ACTIVE,
      CreatedBy: createdBy,
      CreatedOn: new Date(),
      IsProduct: data.IsProduct,
    },
  });

  const promotionDetail = await prisma.$queryRawUnsafe<any[]>(`
    SELECT 
      pd."Id", 
      pd."Price", 
      pd."Status", 
      pd."CreatedBy", 
      pd."CreatedOn", 
      pd."Note",
      pd."Quantity",
      pr."Name" AS "ProductName"
    FROM "sales"."promotion_detail" pd
    LEFT JOIN "sales"."products" pr
      ON pd."ProductId" = pr."Id"
    WHERE pd."Id" = ${created.Id}::bigint
    LIMIT 1
  `);

  if (!promotionDetail || promotionDetail.length === 0) {
    return null;
  }

  return transformPromotionDetailResponse(promotionDetail[0]);
};
