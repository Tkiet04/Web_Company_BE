// Tìm promotion theo tên (không phân biệt hoa thường)
export const findPromotionByName = async (name: string) => {
  return await prisma.promotions.findFirst({
    where: {
      Name: {
        equals: name,
        mode: 'insensitive',
      },
    },
  });
};
import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { Promotion } from "../types/response/promotion";
import { transformPromotionResponse } from "../extensions/promotion/transformPromotionResponse";
import {
  CreatePromotionRequest,
  GetPromotionsRequest,
  UpdatePromotionRequest,
} from "../types/request/promotion";
import { generateId } from "../utils/id.generator";
import { STATUS } from "../constant";
import dayjs from "dayjs";

export const getAllPromotions = async (req: GetPromotionsRequest) => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    promotionType,
    applyDate,
    saleChannel,
  } = req;

  let promotionTypeList: string[] | undefined;
  if (promotionType) {
    promotionTypeList = promotionType.split(",").map((s) => s.trim());
  }

  let saleChannelList: string[] | undefined;
  if (saleChannel) {
    saleChannelList = saleChannel.split(",").map((s) => s.trim());
  }
  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;
  const whereConditions: string[] = [`p."Status" != 'DEL'`];
  if (promotionTypeList?.length) {
    const promotionTypes = promotionTypeList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`p."PromotionType" IN (${promotionTypes})`);
  } else if (typeof promotionType === "string" && promotionType.trim()) {
    whereConditions.push(`p."PromotionType" = '${promotionType.trim()}'`);
  }

  if (saleChannelList?.length) {
    const saleChannels = saleChannelList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`p."SaleChannel" IN (${saleChannels})`);
  } else if (typeof saleChannel === "string" && saleChannel.trim()) {
    whereConditions.push(`p."SaleChannel" = '${saleChannel.trim()}'`);
  }

  // Lấy các promotion còn hiệu lực (ValidTo >= hiện tại hoặc không có hạn)
  // và có ngày bắt đầu (ValidFrom) nằm trong khoảng từ hiện tại đến N ngày tới
  if (applyDate) {
    const days = Number(applyDate);
    if (!isNaN(days) && days > 0) {
      whereConditions.push(`
      p."ValidFrom" <= NOW() + INTERVAL '${days} days'
      AND (p."ValidTo" IS NULL OR p."ValidTo" >= NOW())
    `);
    }
  }

  if (search?.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
    LOWER(p."Name") LIKE LOWER('${term}') OR
    LOWER(p."PromotionType") LIKE LOWER('${term}') OR
    LOWER(CAST(p."BenefitValue" AS TEXT)) LIKE LOWER('${term}') OR
    LOWER(p."SaleChannel") LIKE LOWER('${term}')
  )`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const positionRaw = await prisma.$queryRaw<Promotion[]>`
  SELECT 
    p."Id", 
    p."Name", 
    p."PromotionType", 
    p."BenefitValue", 
    p."BenefitType", 
    p."SaleChannel",
    p."ValidFrom", 
    p."ValidTo", 
    p."Status", 
    p."CreatedBy", 
    p."CreatedOn", 
    p."MaxUsage", 
    p."Description",
    p."MaxUsagePerCustomer",
    p."Note",
    p."Conditions",
    COUNT(od."Id") AS "RemainingUses"
  FROM "sales"."promotions" p
  LEFT JOIN "sales"."order_detail" od 
    ON p."Id" = od."DiscountId" AND od."DiscountType" = 'PROMOTION'
    ${Prisma.raw(whereClause)}
  GROUP BY 
    p."Id", 
    p."Name", 
    p."PromotionType", 
    p."BenefitValue", 
    p."BenefitType", 
    p."SaleChannel", 
    p."ValidFrom", 
    p."ValidTo", 
    p."Status", 
    p."CreatedBy", 
    p."CreatedOn", 
    p."MaxUsage", 
    p."Description",
    p."MaxUsagePerCustomer",
    p."Note",
    p."Conditions"
  ORDER BY p."CreatedOn" DESC
  LIMIT ${limit} OFFSET ${offset}
`;

  const totalRaw = await prisma.$queryRaw<{ count: bigint }[]>`
  SELECT COUNT(*) as count
  FROM "sales"."promotions" p
  ${Prisma.raw(whereClause)}
`;
  const total = Number(totalRaw?.[0]?.count || 0);

  const data: Promotion[] = positionRaw.map(transformPromotionResponse);
  return {
    data,
    pageNum,
    pageSize,
    total,
  };
};

export const createPromotion = async (
  data: CreatePromotionRequest,
  createdBy: string,
  id: string = generateId()
): Promise<Promotion> => {
  // Nếu FE gửi Conditions là object, cần parse lại
  let conditionsObj: any;
  try {
    conditionsObj = typeof data.Conditions === 'string' ? JSON.parse(data.Conditions) : data.Conditions;
  } catch {
    conditionsObj = data.Conditions;
  }
  // Nếu PromotionType là giảm giá thì chỉ lưu buyQuantity, nếu là quà tặng thì lưu cả buyQuantity và giftQuantity
  let conditionsToSave: string;
  if (data.PromotionType === 'Discount') {
    conditionsToSave = JSON.stringify({
      buyQuantity: conditionsObj.buyQuantity
    });
  } else if (data.PromotionType === 'Gift') {
    conditionsToSave = JSON.stringify({
      buyQuantity: conditionsObj.buyQuantity,
      giftQuantity: conditionsObj.giftQuantity
    });
  } else {
    // fallback: lưu như cũ nếu PromotionType khác
    conditionsToSave = JSON.stringify(conditionsObj);
  }
  const created = await prisma.promotions.create({
    data: {
      Id: BigInt(id),
      Name: data.Name,
      Description: data.Description,
      PromotionType: data.PromotionType,
      BenefitType: data.BenefitType,
      BenefitValue: data.BenefitValue,
      SaleChannel: data.SaleChannel,
      Conditions: conditionsToSave,
      ValidFrom: new Date(data.ValidFrom),
      ValidTo: data.ValidTo ? new Date(data.ValidTo) : null,
      MaxUsage: data.MaxUsage,
      MaxUsagePerCustomer: data.MaxUsagePerCustomer,
      Note: data.Note || "",
      Status: data.Status,
      CreatedBy: createdBy,
      CreatedOn: new Date(),
    },
  });
  return transformPromotionResponse(created);
};

export const updatePromotion = async (
  id: string,
  data: UpdatePromotionRequest,
  modifiedBy: string
): Promise<Promotion> => {
  let conditionsObj: any;
  try {
    conditionsObj = typeof data.Conditions === 'string' ? JSON.parse(data.Conditions) : data.Conditions;
  } catch {
    conditionsObj = data.Conditions;
  }
  let conditionsToSave: string;
  if (data.PromotionType === 'Discount') {
    conditionsToSave = JSON.stringify({
      buyQuantity: conditionsObj.buyQuantity
    });
  } else if (data.PromotionType === 'Gift') {
    conditionsToSave = JSON.stringify({
      buyQuantity: conditionsObj.buyQuantity,
      giftQuantity: conditionsObj.giftQuantity
    });
  } else {
    conditionsToSave = JSON.stringify(conditionsObj);
  }
  const updated = await prisma.promotions.update({
    where: {
      Id: BigInt(id),
    },
    data: {
      Name: data.Name,
      Description: data.Description,
      PromotionType: data.PromotionType,
      BenefitType: data.BenefitType,
      BenefitValue: data.BenefitValue,
      SaleChannel: data.SaleChannel,
      Conditions: conditionsToSave,
      ValidFrom: new Date(data.ValidFrom),
      ValidTo: data.ValidTo ? new Date(data.ValidTo) : null,
      MaxUsage: data.MaxUsage,
      MaxUsagePerCustomer: data.MaxUsagePerCustomer,
      Note: data.Note || "",
      Status: data.Status,
      ModifiedBy: modifiedBy,
      ModifiedOn: new Date(),
    },
  });
  return transformPromotionResponse(updated);
};

export const findPromotionById = async (id: string) => {
  return await prisma.promotions.findUnique({
    where: {
      Id: BigInt(id),
      Status: { not: STATUS.DELETED },
    },
  });
};

export const deletePromotion = async (id: string) => {
  return await prisma.promotions.update({
    where: {
      Id: BigInt(id),
    },
    data: {
      Status: STATUS.DELETED,
    },
  });
};

export const changeStatus = async (id: string, status: string) => {
  const result = await prisma.promotions.update({
    where: {
      Id: BigInt(id),
    },
    data: {
      Status: status,
    },
  });
  return transformPromotionResponse(result);
};
