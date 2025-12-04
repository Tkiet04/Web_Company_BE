import {
  AuthOnlyRequest,
  AuthWithBody,
  AuthWithParams,
  BaseListRequest,
  QueryRequest,
} from "../types/request";
import { AddDeviceRequest, GetUserDevicesRequest } from "../types/request/device";
import { AppError } from "../utils/AppError";
import { ResponseHelper } from "../utils/response";
import * as deviceDb from "../db/device.db-prisma";
import { STATUS } from "../constant";
import { extractListQueryParams } from "../utils/parser";

export const addDevice = async (req: AuthWithBody<AddDeviceRequest>) => {
  const { deviceId, deviceType, appName } = req.body;

  await deviceDb.upsertDevice({
    deviceId,
    deviceType,
    appName,
    userId: req.user.id,
    createdBy: req.user.name,
  });   
  return ResponseHelper.success(null, "Device marked as trusted");
};

export const listDevices = async (req: AuthOnlyRequest) => {
  const devices = await deviceDb.findActiveDevicesByUserId(req.user.id);
  return ResponseHelper.success(devices.data, "Devices retrieved successfully");
};

export const revokeDevice = async (
  req: AuthWithParams<{ id: string }>
) => {
  const { id } = req.params;
  const device = await deviceDb.findActiveDeviceByUserIdAndDeviceId(
    req.user.id,
    id
  );
  if (!device) throw AppError.notFound("DEVICE_NOT_FOUND");

  await deviceDb.updateDeviceStatusByUserIdAndDeviceId(id, STATUS.REVOKED, req.user.id);
  return ResponseHelper.success(null, "Device revoked successfully");
};

export const revokeDeviceByUserIdAndDeviceId = async (id: string, userId: string) => {
  await deviceDb.updateDeviceStatusByUserIdAndDeviceId(id, STATUS.DELETED, userId);
};

export const markDeviceAsTrusted = async (
  req: AuthWithBody<{ deviceId: string, userId: string }>
) => {
  const { deviceId, userId } = req.body;
  await deviceDb.markDeviceAsTrustedByDeviceId(deviceId, userId);
  return ResponseHelper.success(null, "Device marked as trusted");
};

export const listAllDevices = async (req: AuthOnlyRequest) => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { data, total } = await deviceDb.findAllDevicesByUserId({
    userId: req.user.id,
    ...filters,
    ...pagination,
  });
  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Devices retrieved successfully"
  );
};


export const getDeviceCountGroupedByUser = async (
  req: QueryRequest<BaseListRequest>
) => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { search, status } = filters;

  const { data, total } = await deviceDb.getDeviceCountGroupedByUser({
    pageNum: pagination.pageNum,
    pageSize: pagination.pageSize,
    search,
    status,
    sortBy: filters.sortBy,
    sortDirection: filters.sortDirection,
  });

  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy thống kê thiết bị theo người dùng thành công"
  );
};

export const getUserDevices = async (
  username: string,
  req: QueryRequest<GetUserDevicesRequest>
) => {
  try {
    const normalizedUsername = username.toLowerCase();
    const { pagination, filters } = extractListQueryParams<GetUserDevicesRequest>(req.query);

    const { data, total } = await deviceDb.getUserActiveDevicesWithPagination(
      normalizedUsername,
      {
        ...filters,
        ...pagination,
      }
    );

    return ResponseHelper.paginated(
      data,
      { ...pagination, total },
      "Lấy danh sách thiết bị và phiên truy cập gần nhất thành công"
    );
  } catch (error) {
    console.error("[DeviceService] getUserDevices error:", error);
    throw AppError.internal(
      "GET_USER_DEVICES_ERROR",
      "Không thể lấy danh sách thiết bị người dùng"
    );
  }
};

export const revokeDeviceByAdmin = async (userId: string, deviceId: string, revokeBy: string) => {
  const device = await deviceDb.findActiveDeviceByUserIdAndDeviceId(userId, deviceId);

  if (!device) {
    throw AppError.notFound("DEVICE_NOT_FOUND", "Không tìm thấy thiết bị");
  }

  if (device.Status === STATUS.REVOKED) {
    throw AppError.badRequest("DEVICE_ALREADY_REVOKED", "Thiết bị đã bị thu hồi trước đó");
  }

  await deviceDb.updateDeviceStatusByUserIdAndDeviceId(deviceId, STATUS.DELETED, userId, revokeBy);

  return ResponseHelper.success(null, "Thu hồi thiết bị thành công");
};





