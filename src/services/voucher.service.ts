import { AppError } from "../utils/AppError";
import { ResponseHelper } from "../utils/response";
import * as voucherDb from "../db/voucher.db-prisma";
import {
  GetAllVouchersResponse,
  CreateVoucherResponse,
  UpdateVoucherResponse,
  DeleteVoucherResponse,
} from "../types/response/voucher";
import {
  BaseListRequest,
  ParamsRequest,
  QueryRequest,
  AuthWithBody,
  AuthWithParams,
} from "../types/request/base";
import { extractListQueryParams } from "../utils/parser";
import {
  CreateVoucherRequest,
  GetVouchersRequest,
  UpdateVoucherRequest,
} from "../types/request/voucher";
import { transformVoucher, transformVoucherList } from "../extensions/voucher/transformVoucherResponse";

export const getAllVouchers = async (
  req: QueryRequest<GetVouchersRequest>
): Promise<GetAllVouchersResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { data, total } = await voucherDb.findAllVouchers({
    ...filters,
    ...pagination,
  });
  
  return ResponseHelper.paginated(
    transformVoucherList(data),
    { ...pagination, total },
    "Lấy danh sách voucher thành công"
  );
};

export const createVoucher = async (
  req: AuthWithBody<CreateVoucherRequest>
): Promise<CreateVoucherResponse> => {
  const { user, body } = req;

  // Map status values to valid database values
  const statusMap: { [key: string]: string } = {
    "ACTIVE": "ACT",
    "INACTIVE": "INA", 
    "PENDING": "PND",
    "DELETED": "DEL"
  };

  const validStatus = body.status ? statusMap[body.status] || body.status : "PND";

  const result = await voucherDb.createVoucher({ ...body, status: validStatus }, user.id);
  
  return ResponseHelper.success(transformVoucher(result), "Tạo voucher thành công");
};

export const updateVoucher = async (
  req: AuthWithParams<{ id: string }> & AuthWithBody<UpdateVoucherRequest>
): Promise<UpdateVoucherResponse> => {
  const { user, body, params } = req;

  const result = await voucherDb.updateVoucher(params.id, body, user.id);
  
  return ResponseHelper.success(transformVoucher(result), "Cập nhật voucher thành công");
};

export const deleteVoucher = async (
  req: AuthWithParams<{ id: string }>
): Promise<DeleteVoucherResponse> => {
  const { user, params } = req;
  await voucherDb.deleteVoucher(params.id, user.id);
  return ResponseHelper.success(null, "Xóa voucher thành công");
};