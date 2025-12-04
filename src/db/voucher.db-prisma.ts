import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { Voucher } from "../types/response/voucher";

// Interface for raw data from database
interface VoucherRaw {
  Id: bigint;
  Code: string;
  VoucherType: string;
  Description: string;
  DiscountType: string;
  ForCustomerId: bigint[];
  DiscountValue: number;
  MinOrderValue: number;
  ValidFrom: Date;
  ValidTo: Date;
  Status: string;
  MaxUsage: number;
  Note: string;
  CanApplyPromotionId: bigint[];
  CreatedOn: Date;
  CreatedBy: string;
  ModifiedOn: Date;
  ModifiedBy: string;
}

import {
  CreateVoucherRequest,
  GetVouchersRequest,
  UpdateVoucherRequest,
} from "../types/request/voucher";
import { BaseListRequest } from "../types/request/base";
import { generateId } from "../utils/id.generator";
import { STATUS } from "../constant";

export const findAllVouchers = async (
  req: GetVouchersRequest
): Promise<{
  data: VoucherRaw[];
  pageNum: number;
  pageSize: number;
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    searchBy,
    sortBy = "createdOn",
    sortDirection = "desc",
    status,
    validFrom,
    validTo
  } = req;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [];
  if (status) {
    const statusList = status.split(",").map(s => `'${s.trim()}'`);
    whereConditions.push(`v."Status" IN (${statusList.join(",")})`);
  }

  if (validFrom && validFrom.trim()) {
    whereConditions.push(`DATE(v."ValidFrom") >= '${validFrom.trim()}'`);
  }

  if (validTo && validTo.trim()) {
    whereConditions.push(`DATE(v."ValidTo") <= '${validTo.trim()}'`);
  }

  if (search && search.trim()) {
    const term = `%${search.trim().toLowerCase()}%`;
    if (searchBy === "code"){
        whereConditions.push(` LOWER(v."Code") LIKE '${term}'`);
    }
    else if (searchBy === "description"){
        whereConditions.push(` LOWER(v."Description") LIKE '${term}'`);
    }
    else{
        whereConditions.push(`(
            LOWER(v."Code") LIKE '${term}' OR
            LOWER(v."Description") LIKE '${term}'
        )`);
    }
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const columnMap: { [key: string]: string } = {
    createdOn: "CreatedOn",
    modifiedOn: "ModifiedOn",
    code: "Code",
    description: "Description",
    validFrom: "ValidFrom",
    validTo: "ValidTo",
    discountValue: "DiscountValue",
    minOrderValue: "MinOrderValue",
  };

  const safeSortBy = columnMap[sortBy] || sortBy;
  const safeSortDirection = sortDirection.toLowerCase() === "asc" ? "ASC" : "DESC";

  const vouchersRaw = await prisma.$queryRaw<VoucherRaw[]>`
    SELECT
      v."Id",
      v."Code",
      v."VoucherType",
      v."Description",
      v."DiscountType",
      v."ForCustomerId",
      v."DiscountValue",
      v."MinOrderValue",
      v."ValidFrom",
      v."ValidTo",
      v."Status",
      v."MaxUsage",
      v."Note",
      v."CanApplyPromotionId",
      v."CreatedOn",
      v."CreatedBy",
      v."ModifiedOn",
      v."ModifiedBy"
    FROM "sales"."vouchers" v
    ${Prisma.raw(whereClause)}
    ORDER BY v."${Prisma.raw(safeSortBy)}" ${Prisma.raw(safeSortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `;

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count
    FROM "sales"."vouchers" v
    ${whereClause}
  `);

  const total = totalRaw?.[0]?.count || 0;

  return {
    data: vouchersRaw,
    pageNum,
    pageSize,
    total,
  };
};

export function parseDDMMYYYY(dateStr: string): Date {
  const [day, month, year] = dateStr.split("/").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export const createVoucher = async (
  data: CreateVoucherRequest,
  createdBy: string,
) => {
  const newId = generateId();
  const voucher = await prisma.vouchers.create({
    data: {
        Id: BigInt(newId),
        Code: data.code.trim().substring(0, 50),
        VoucherType: data.voucherType.trim().substring(0, 50),
        Description: data.description?.trim() || '',
        DiscountType: data.discountType?.trim().substring(0, 50),
        ForCustomerId: data.forCustomerId ? data.forCustomerId.map(id => BigInt(id)) : [],
        DiscountValue: data.discountValue,
        MinOrderValue: data.minOrderValue,
        ValidFrom: parseDDMMYYYY(data.validFrom),
        ValidTo: parseDDMMYYYY(data.validTo),
        Status: data.status || "PND",
        MaxUsage: data.maxUsage,
        Note: data.note?.trim(),
        CanApplyPromotionId: data.canApplyPromotionId ? data.canApplyPromotionId.map(id => BigInt(id)) : [],
        CreatedBy: createdBy,
        CreatedOn: new Date(),
    }
  });
  return voucher;
};

export const updateVoucher = async (
  id: string,
  data: UpdateVoucherRequest,
  modifiedBy: string,
) => {
  const voucher = await prisma.vouchers.update({
    where: { Id: BigInt(id) },
    data: {
        VoucherType: data.voucherType?.trim().substring(0, 50),
        Description: data.description?.trim().substring(0, 500),
        DiscountType: data.discountType?.trim().substring(0, 50),
        ForCustomerId: data.forCustomerId ? data.forCustomerId.map(id => BigInt(id)) : undefined,
        DiscountValue: data.discountValue,
        MinOrderValue: data.minOrderValue,
        ValidFrom: data.validFrom ? parseDDMMYYYY(data.validFrom) : undefined,
        ValidTo: data.validTo ? parseDDMMYYYY(data.validTo) : undefined,
        Status: data.status,
        MaxUsage: data.maxUsage,
        Note: data.note?.trim(),
        CanApplyPromotionId: data.canApplyPromotionId ? data.canApplyPromotionId.map(id => BigInt(id)) : undefined,
        ModifiedBy: modifiedBy,
        ModifiedOn: new Date(),
    }
  });
  return voucher;
};

export const deleteVoucher = async (
  id: string,
  modifiedBy: string,
) => {
  const voucher = await prisma.vouchers.update({
    where: { Id: BigInt(id) },
    data: {
        Status: "DEL",
        ModifiedBy: modifiedBy,
        ModifiedOn: new Date(),
    }
  });
  return voucher;
};


