import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import * as customerService from "../services/customer.service";
import { 
    AuthenticatedRequest, 
    QueryRequest, 
    ParamsRequest, 
    GetCustomersByRankRequest
} from "../types/request";
import {
    CreateCustomerGroupResponse,
    DeleteCustomerGroupResponse,
    GetAllCustomerGroupResponse,
    GetCustomerGroupDetailResponse,
    UpdateCustomerGroupResponse
 } from "../types/response/customer";

export const listCustomers = catchAsyncErrorWithCode(
  async (req: QueryRequest<any>, res: Response) => {
    const result = await customerService.listCustomers(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const createCustomer = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{}, any>, res: Response) => {
    const result = await customerService.createCustomer(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateCustomer = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{ id: string }, any>, res: Response) => {
    const result = await customerService.updateCustomer(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const getCustomerDetail = catchAsyncErrorWithCode(
  async (req: ParamsRequest<{ id: string }>, res: Response) => {
    const result = await customerService.getCustomerDetail(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const listCustomerRanks = catchAsyncErrorWithCode(
  async (req: QueryRequest<any>, res: Response) => {
    const result = await customerService.getCustomerRank(req);
    res.status(result.statusCode).json(result);
  },
  "GET_CUSTOMER_RANK_ERROR"
);

export const createCustomerRank = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{}, any>, res: Response) => {
    const result = await customerService.createCustomerRank(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateCustomerRank = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{ id: string }, any>, res: Response) => {
    const result = await customerService.updateCustomerRank(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const getCustomerRankDetail = catchAsyncErrorWithCode(
  async (req: QueryRequest<GetCustomersByRankRequest> & ParamsRequest<{ id: string }>, res: Response) => {
    const result = await customerService.getCustomerRankDetail(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);
export const getAllCustomerGroup = catchAsyncErrorWithCode(
  async (req: QueryRequest<{}>, res: Response<GetAllCustomerGroupResponse>) => {
    const result = await customerService.getAllCustomerGroup(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const deleteCustomerRank = catchAsyncErrorWithCode(
  async (req: ParamsRequest<{ id: string }>, res: Response) => {
    const result = await customerService.deleteCustomerRank(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);

export const createCustomerGroup = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{}>, res: Response<CreateCustomerGroupResponse>) => {
    const result = await customerService.createCustomerGroup(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateCustomerGroup = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{ id: string }>, res: Response<UpdateCustomerGroupResponse>) => {
    const result = await customerService.updateCustomerGroup(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const deleteCustomerGroup = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{ id: string }>, res: Response<DeleteCustomerGroupResponse>) => {
    const result = await customerService.deleteCustomerGroup(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);

export const getCustomerGroupDetail = catchAsyncErrorWithCode(
  async (req: ParamsRequest<{ id: string }>, res: Response<GetCustomerGroupDetailResponse>) => {
    const result = await customerService.getCustomerGroupDetail(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);