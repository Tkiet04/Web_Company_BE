import {
  AuthenticatedRequest,
  BodyRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as supplierService from "../services/supplier.service";
import { Response } from "express";
import {
  AddSupplierGroupRequest,
  GetSupplierGroupRes,
  UpdateSupplierGroupRequest,
} from "../types/request/supplier";
import {
  CreateSupplierGroupResponse,
  GetSupplierGroupResponse,
  UpdateSuppplierGroupResponse,
} from "../types/response/supplier";
import { BaseResponse } from "../types/response/base";

export const getSupplierGroup = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<GetSupplierGroupRes>,
    res: Response<GetSupplierGroupResponse>
  ) => {
    const result = await supplierService.getSupplierGroup(req);
    res.status(result.statusCode).json(result);
  },
  "GET_SUPPLIER_GROUP_ERROR"
);

export const addSupplierGroup = catchAsyncErrorWithCode(
  async (
    req: BodyRequest<AddSupplierGroupRequest>,
    res: Response<CreateSupplierGroupResponse>
  ) => {
    const result = await supplierService.addSupplierGroup(req);
    res.status(result.statusCode).json(result);
  },
  "ADD_SUPPLIER_GROUP_ERROR"
);

export const updateSupplierGroup = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{ id: string }, UpdateSupplierGroupRequest>,
    res: Response<UpdateSuppplierGroupResponse>
  ) => {
    const result = await supplierService.updateSupplierGroup(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_SUPPLIER_GROUP_ERROR"
);

export const deleteSupplierGroup = catchAsyncErrorWithCode(
  async (
    req: ParamsRequest<{ id: string }>,
    res: Response<BaseResponse<null>>
  ) => {
    const result = await supplierService.deleteSupplierGroup(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_SUPPLIER_GROUP_ERROR"
);
