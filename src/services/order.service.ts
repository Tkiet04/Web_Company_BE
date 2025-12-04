import { ResponseHelper } from "../utils/response";
import { AuthWithParams, GetOrderDetailReq } from "../types/request";
import { orderDb } from "../db";
import { Order } from "../types/response/order";

export const getOrdersOfUser = async (req: GetOrderDetailReq) => {
  const result = await orderDb.findOrdersByUserId(req);
  return ResponseHelper.paginated<Order>(
    result.data,
    {
      pageNum: result.pageNum,
      pageSize: result.pageSize,
      total: result.total,
    },
    "Fetched order detail successfully"
  );
};

export const getOrderDetail = async (req: AuthWithParams<{id: string}>) => {
  const result = await orderDb.findOrderDetails(req.params.id);
  return ResponseHelper.success<Order | null>(
    result as unknown as Order | null,
    "Fetched order detail successfully"
  );
};


