import { Response } from "express";
import * as voucherService from "../services/voucher.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import {
  BaseListRequest,
  QueryRequest,
  AuthWithBody,
  AuthWithParams,
} from "../types/request/base";
import {
  GetAllVouchersResponse,
  CreateVoucherResponse,
  UpdateVoucherResponse,
  DeleteVoucherResponse,
} from "../types/response/voucher";
import { 
    CreateVoucherRequest, 
    GetVouchersRequest, 
    UpdateVoucherRequest 
} from "../types/request/voucher";

export const getAllVoucher = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetVouchersRequest>,
    res: Response<GetAllVouchersResponse>
  ) => {
    const result = await voucherService.getAllVouchers(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const createVoucher = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<CreateVoucherRequest>,
    res: Response<CreateVoucherResponse>
  ) => {
    const result = await voucherService.createVoucher(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateVoucher = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ code: string }> & AuthWithBody<UpdateVoucherRequest>,
    res: Response<UpdateVoucherResponse>
  ) => {
    const result = await voucherService.updateVoucher(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const deleteVoucher = catchAsyncErrorWithCode(
  async (
    req: AuthWithParams<{ id: string }>,
    res: Response<DeleteVoucherResponse>
  ) => {
    const result = await voucherService.deleteVoucher(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);