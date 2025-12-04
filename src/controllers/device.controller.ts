import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import {
  AuthOnlyRequest,
  AuthWithBody,
  AuthWithParams,
  AddDeviceRequest,
  QueryRequest,
} from "../types/request";
import { GetUserDevicesRequest } from "../types/request/device";
import { Request, Response } from "express";
import * as deviceService from "../services/device.service";

export const addDevice = catchAsyncErrorWithCode(
  async (req: AuthWithBody<AddDeviceRequest>, res: Response) => {
    const result = await deviceService.addDevice(req);
    res.status(result.statusCode).json(result);
  },
  "DEVICE_ADD_ERROR"
);

export const markDeviceAsTrusted = catchAsyncErrorWithCode(
  async (req: AuthWithBody<{ deviceId: string, userId: string }>, res: Response) => {
    const result = await deviceService.markDeviceAsTrusted(req);
    res.status(result.statusCode).json(result);
  },
  "DEVICE_MARK_AS_TRUSTED_ERROR"
);

export const listDevices = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response) => {
    const result = await deviceService.listAllDevices(req);
    res.status(result.statusCode).json(result);
  },
  "DEVICE_LIST_ERROR"
);


export const revokeDevice = catchAsyncErrorWithCode(
  async (req: AuthWithParams<{ id: string }>, res: Response) => {
    const result = await deviceService.revokeDevice(req);
    res.status(result.statusCode).json(result);
  },
  "DEVICE_REVOKE_ERROR"
);
export const getDeviceCountGroupedByUser = catchAsyncErrorWithCode(
  async (req: AuthOnlyRequest, res: Response) => {
    const result = await deviceService.getDeviceCountGroupedByUser(req);
    res.status(result.statusCode).json(result);
  },
  "DEVICE_USER_STATS_ERROR"
);

export const getUserDevices = catchAsyncErrorWithCode(
  async (req: QueryRequest<GetUserDevicesRequest> & Request<{ username: string }>, res: Response) => {
    const { username } = req.params;
    const result = await deviceService.getUserDevices(username, req);
    res.status(result.statusCode).json(result);
  },
  "GET_USER_DEVICES_ERROR"
);

export const revokeDeviceByAdmin = catchAsyncErrorWithCode(
  async (req: AuthWithBody<{ userId: string; deviceId: string }>, res: Response) => {
    const { userId, deviceId } = req.body;
    const revokeBy = req.user.name;
    const result = await deviceService.revokeDeviceByAdmin(userId, deviceId, revokeBy);
    res.status(result.statusCode).json(result);
  },
  "REVOKE_DEVICE_BY_ADMIN_ERROR"
);

