import prisma from "../config/prisma.config";
import { convertBigIntToString } from "../utils/bigint";
import { Prisma } from "@prisma/client";
import { generateId } from "../utils/id.generator";
import { CURRENCY, STATUS } from "../constant";
import { CreateQuotationData, CreateQuotationDetailData } from "../types/request";

export const findQuotationById = async (id: string) => {
  const q = await prisma.quotations.findUnique({ where: { Id: BigInt(id) } });
  return q ? convertBigIntToString(q) : null;
};

export const findQuotationDetails = async (quotationId: string) => {
  const rows = await prisma.quotation_detail.findMany({
    where: { QuotationId: BigInt(quotationId) },
  });
  return rows.map(convertBigIntToString);
};


export const createQuotation = async (data: CreateQuotationData) => {
  const created = await prisma.quotations.create({
    data: {
      Id: BigInt(generateId()),
      CustomerId: BigInt(data.customerId),
      QuotationDate: data.quotationDate,
      Channel: data.channel,
      ShopId: BigInt(data.shopId),
      Freight: data.freight !== undefined ? new Prisma.Decimal(data.freight) : undefined,
      Note: data.note,
      DiscountId: data.discountId ? BigInt(data.discountId) : undefined,
      Currency: data.currency ?? CURRENCY.VND,
      Status: STATUS.PENDING,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
    },
  });
  return convertBigIntToString(created);
};



export const createQuotationDetail = async (data: CreateQuotationDetailData) => {
  const totalBT = new Prisma.Decimal(data.quantity).mul(new Prisma.Decimal(data.priceBT));
  const discountBT = new Prisma.Decimal(0);
  const tax = totalBT.mul(new Prisma.Decimal(data.taxPercent)).div(new Prisma.Decimal(100));
  const totalAT = totalBT.add(tax).sub(discountBT);

  const created = await prisma.quotation_detail.create({
    data: {
      Id: BigInt(generateId()),
      QuotationId: BigInt(data.quotationId),
      ProductId: BigInt(data.productId),
      Quantity: new Prisma.Decimal(data.quantity),
      PriceBT: new Prisma.Decimal(data.priceBT),
      TotalBT: totalBT,
      DiscountType: data.discountType,
      DiscountId: BigInt(data.discountId),
      DiscountBT: discountBT,
      Tax: tax,
      TotalAT: totalAT,
      Note: data.note,
      Status: STATUS.PENDING,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
    },
  });
  return convertBigIntToString(created);
};


