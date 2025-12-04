import prisma from "../config/prisma.config";
import { convertBigIntToString } from "../utils/bigint";
import { GetOrderDetailReq } from "../types/request";
import { extractListQueryParams } from "../utils/parser";
import { transformOrderResponse } from "../extensions/order/transform";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS } from "../constant";

export const findOrdersByUserId = async (
  req: GetOrderDetailReq
) => {
 
  const pageNumber = typeof req.query.pageNum === "string" ? parseInt(req.query.pageNum, 10) : req.query.pageNum || 1;
  const pageLimit = typeof req.query.pageSize === "string" ? parseInt(req.query.pageSize, 10) : req.query.pageSize || 10;
  const skip = pageNumber && pageLimit ? (pageNumber - 1) * pageLimit : undefined;
  const take = pageLimit || undefined;

  // Default sort
  const orderBy: any = req.query.sortBy
    ? { [req.query.sortBy]: req.query.sortDirection || DEFAULT_PAGINATION.sortDirectionAsc }
    : { CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc };

  // Build where clause
  const where: any = { CustomerId: BigInt(req.params.id) };
  if (req.query.status) {
    where.Status = req.query.status;
  }
  if (req.query.search) {
    const field = req.query.searchBy || "Note";
    // Use contains for string fields; if field is invalid, Prisma will throw which is fine for now
    where[field] = { contains: req.query.search, mode: QUERY_CONSTANTS.insensitive };
  }
  if (req.query.fromDate || req.query.toDate) {
    const gte = req.query.fromDate ? new Date(req.query.fromDate) : undefined;
    const lte = req.query.toDate ? new Date(req.query.toDate) : undefined;
    where.OrderDate = { ...(gte ? { gte } : {}), ...(lte ? { lte } : {}) };
  }

  // Get total count for pagination
  const totalRaw = await prisma.orders.count({ where });
  const orders = await prisma.orders.findMany({ where, orderBy, skip, take });
  return {
    data: orders.map(transformOrderResponse),
    pageNum: Number(pageNumber),
    pageSize: Number(pageLimit),
    total: Number(totalRaw),
  };
};

export const findOrderDetails = async (orderId: string) => {
  const id = BigInt(orderId);

  const order = await prisma.orders.findUnique({ where: { Id: id } });
  if (!order) {
    return null;
  }

  const details = await prisma.order_detail.findMany({ where: { OrderId: id } });

  const productIds = Array.from(
    new Set(
      details
        .map(d => d.ProductId)
        .filter((v): v is bigint => typeof v === "bigint")
    )
  );

  const products = productIds.length
    ? await prisma.products.findMany({ where: { Id: { in: productIds } } })
    : [];

  const productMap = new Map(products.map(p => [p.Id, p]));

  const lineItems = details.map(d => {
    const product = d.ProductId ? productMap.get(d.ProductId) : undefined;
    return {
      id: d.Id,
      productId: d.ProductId,
      productCode: product?.ProductCode ?? null,
      productName: product?.Name ?? null,
      quantity: d.Quantity,
      priceBT: d.PriceBT,
      totalBT: d.TotalBT,
      discountType: d.DiscountType ?? null,
      discountBT: d.DiscountBT,
      tax: d.Tax,
      totalAT: d.TotalAT,
      note: d.Note ?? null,
      status: d.Status ?? null,
    };
  });

  const header = transformOrderResponse(order);

  return convertBigIntToString({
    ...header,
    items: lineItems,
  });
};

export const findOrderById = async (id: string) => {
  const order = await prisma.orders.findUnique({ where: { Id: BigInt(id) } });
  return order ? convertBigIntToString(order) : null;
};


