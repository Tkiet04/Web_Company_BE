import {
  AuthenticatedRequest,
  AuthOnlyRequest,
  AuthWithBody,
  QueryRequest,
} from "../types/request";
import { RevokeAllSessionsResponse } from "../types/response/userSession";
import { ResponseHelper } from "../utils/response";
import { AppError } from "../utils/AppError";
import { UserSessionResult } from "../types/response/userSession";
import { UserWithSessionCountRow } from "../types/response/userSession";

import { generateId } from "../utils/id.generator";
import { convertBigIntToString } from "../utils/bigint";
import { CreateSessionRequest } from "../types/request/auth";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import {
  GetUserDevicesRequest,
  RevokeSessionByRefreshToken,
  RevokeSessionRequest,
  ValidateSessionRequest,
} from "../types/request/userSession";
import * as userSessionDb from "../db/userSession.db-prisma";
import { extractListQueryParams } from "../utils/parser";
import { get2FAStatus, verifyLogin } from "./2fa.service";
import prisma from "../config/prisma.config";
import { UAParser } from "ua-parser-js";
import type { Request as ExpressRequest } from "express";

// Helpers
const truncate = (s: string, n: number) =>
  s && s.length > n ? s.slice(0, n) : s || "";

const getClientIp = (req: ExpressRequest): string => {
  const xf = req.headers["x-forwarded-for"];
  const first = Array.isArray(xf) ? xf[0] : xf?.split(",")[0];
  const raw = (first?.trim() ||
    req.socket.remoteAddress ||
    "Unknown") as string;
  // Normalize IPv6-mapped IPv4
  return raw.replace(/^::ffff:/, "");
};

type BuildDeviceInfoExtra = {
  deviceType?: "web" | "mobile" | "desktop" | "native";
  appName?: string;
  appVersion?: string;
};

const buildDeviceInfo = (req: ExpressRequest, extra?: BuildDeviceInfoExtra) => {
  const uaRaw = (req.get("user-agent") || "") as string;

  const parsed = new UAParser(uaRaw).getResult();
  const chBrands = req.get("sec-ch-ua") || null;
  const chMobile = req.get("sec-ch-ua-mobile"); // "?0" | "?1"
  const chPlatform = req.get("sec-ch-ua-platform");

  const deviceType = extra?.deviceType ?? (parsed.device.type as any) ?? "web";
  const appName = extra?.appName ?? "frontend";
  const appVersion = extra?.appVersion;

  // Label dễ đọc (nếu bạn muốn lưu chuỗi thay vì JSON)
  const label =
    `${parsed.os.name || "Unknown OS"} ${parsed.os.version || ""}`.trim() +
    " • " +
    `${parsed.browser.name || "Unknown"} ${
      parsed.browser.version || ""
    }`.trim() +
    ` • ${deviceType} (${appName}${appVersion ? " " + appVersion : ""})`;

  // JSON gọn để phân tích/truy vấn
  const json = {
    deviceType,
    appName,
    appVersion,
    os: { name: parsed.os.name, version: parsed.os.version },
    browser: {
      name: parsed.browser.name,
      version: parsed.browser.version,
      major: parsed.browser.major,
    },
    engine: parsed.engine.name,
    device: parsed.device.type || "desktop",
    isMobile: chMobile === "?1" || parsed.device.type === "mobile",
    platform: chPlatform || parsed.os.name || null,
    uaBrands: chBrands,
  };

  return { uaRaw, label, jsonStr: JSON.stringify(json) };
};
export const createSession = async (
  data: CreateSessionRequest
): Promise<void> => {
  const sessionId = generateId();
  
  // Set expiration based on remember me choice
  const expiresAt = data.rememberMe 
    ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
    : new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    
  const { uaRaw, jsonStr, label } = buildDeviceInfo(data.req);

  // Ưu tiên JSON gọn; nếu cần label, đổi sang label.
  const deviceInfoStr = truncate(jsonStr || label, 500);

  const ipAddress = truncate(getClientIp(data.req), 45);
  const userAgent = truncate(uaRaw || "Unknown", 1000);
  const deviceId = data.deviceId ? truncate(data.deviceId, 100) : "";

  await userSessionDb.createSessionDb({
    sessionId: sessionId, // maps to "Id"
    userId: String(data.user.Id), // maps to "UserId"
    sessionToken: data.sessionToken, // "SessionToken"
    refreshToken: data.refreshToken, // "RefreshToken"
    deviceInfo: deviceInfoStr, // "DeviceInfo" (<=500)
    ipAddress: ipAddress, // "IpAddress" (<=45)
    userAgent: userAgent, // "UserAgent" (<=1000)
    expiresAt: expiresAt, // "ExpiresAt"
    createdBy: truncate(data.user.UserName || "system", 100),
    deviceId: deviceId, // "DeviceId" (<=100)
  });
};

export const validateSession = async (
  data: ValidateSessionRequest
): Promise<boolean> => {
  const session = await userSessionDb.findActiveSessionByToken(
    data.sessionToken
  );
  if (!session) {
    return false;
  }
  const deletedSession = await userSessionDb.findDeletedSessionToken(
    data.sessionToken
  );
  if (deletedSession?.Status == STATUS.DELETED) {
    return false;
  }

  if (data.refreshToken && session.RefreshToken !== data.refreshToken) {
    return false;
  }
  await userSessionDb.updateSessionLastAccessed(session.Id);
  return true;
};

export const revokeSession = async (
  data: RevokeSessionRequest
): Promise<void> => {
  await userSessionDb.updateSessionStatusByTokenOrUserId({
    sessionToken: data.sessionToken,
    userId: data.userId,
    status: STATUS.EXPIRED,
  });
};

export const revokeSessionByRefreshToken = async (
  data: RevokeSessionByRefreshToken
): Promise<void> => {
  await userSessionDb.updateSessionStatusByRefreshTokenOrUserId({
    refreshToken: data.refreshToken,
    userId: data.userId,
    status: STATUS.EXPIRED,
  });
};

export const revokeSessionByUserId = async (userId: string): Promise<void> => {
  await userSessionDb.updateSessionStatusByUserId(userId, STATUS.EXPIRED);
};

export const revokeAllUserSessions = async (userId: string): Promise<void> => {
  await userSessionDb.revokeAllSessions(BigInt(userId));
};

export const getUserSessions = async (userId: string) => {
  const sessions = await userSessionDb.findActiveSessionsByUserId(userId);
  return convertBigIntToString(sessions);
};

export const cleanupExpiredSessions = async (): Promise<void> => {
  await userSessionDb.cleanupExpiredSessionsDb();
};

export const revokeAllSessions = async (
  req: AuthenticatedRequest
): Promise<RevokeAllSessionsResponse> => {
  const userId = req.user.id;
  await userSessionDb.revokeAllSessions(BigInt(userId));
  return ResponseHelper.success(null, "Thu hồi thành công");
};

interface PaginateOptions {
  pageNum: number;
  pageSize: number;
  search?: string;
  statuses?: string[];
  hasSessionsOnly?: boolean;
  sortBy?: string; // mới
  sortOrder?: "asc" | "desc"; // mới
  createdOn?: string;
}

export const getAllUsersWithSessionCount = async ({
  pageNum,
  pageSize,
  search = "",
  statuses = [],
  hasSessionsOnly = true,
  sortBy = "CreatedOn",
  sortOrder = "desc",
}: PaginateOptions) => {
  const offset = (pageNum - 1) * pageSize;

  const totalItems = await userSessionDb.countUsersWithSessionCount({
    search,
    statuses,
    hasSessionsOnly,
  });

  const rows = await userSessionDb.listUsersWithSessionCount({
    limit: pageSize,
    offset,
    search,
    statuses,
    hasSessionsOnly,
    sortBy,
    sortOrder,
  });

  const data = rows.map((u: UserWithSessionCountRow) => ({
    id: u.Id.toString(),
    displayName: u.DisplayName,
    email: u.Email,
    totalSessions: u.TotalSessions,
    activeSessions: u.ActiveSessions,
  }));

  const totalPages = Math.ceil(totalItems / pageSize);

  return ResponseHelper.paginated(
    data,
    { pageNum, pageSize, total: totalItems, totalPages },
    "Lấy danh sách user thành công"
  );
};

export const getUserSessionsByUserId = async (
  userId: string,
  pageNum = 1,
  pageSize = 10,
  statuses?: string[],
  sortBy: typeof DEFAULT_PAGINATION.sortBy | "deviceType" = DEFAULT_PAGINATION.sortBy,
  sortOrder: typeof DEFAULT_PAGINATION.sortDirectionAsc | typeof DEFAULT_PAGINATION.sortDirectionDesc = DEFAULT_PAGINATION.sortDirectionDesc
) => {
  const offset = (pageNum - 1) * pageSize;
  const totalItems = await userSessionDb.countUserSessionsByUserId(
    userId,
    statuses
  );
  const sessions = await userSessionDb.listUserSessionsByUserIdPaginated({
    userId,
    limit: pageSize,
    offset,
    statuses,
    sortBy,
    sortOrder,
  });

  const data = sessions.map((s: UserSessionResult) => ({
    id: s.Id.toString(),
    sessionToken: s.SessionToken.substring(0, 20) + "...",
    deviceInfo: s.DeviceInfo,
    ipAddress: s.IpAddress,
    userAgent: s.UserAgent,
    expiresAt: s.ExpiresAt,
    lastAccessedOn: s.LastAccessedOn,
    revokedOn: s.RevokedOn,
    status: s.Status,
    createdOn: s.CreatedOn,
    deviceId: s.DeviceId,
    deviceType: s.DeviceType,
    appName: s.AppName,
  }));

  const totalPages = Math.ceil(totalItems / pageSize);
  return ResponseHelper.paginated(
    data,
    { pageNum, pageSize, total: totalItems, totalPages },
    "Lấy danh sách phiên đăng nhập thành công"
  );
};

export const revokeSessionById = async (sessionId: string) => {
  const existingSession = await userSessionDb.findSessionById(sessionId);

  if (!existingSession) {
    throw AppError.notFound(
      "Phiên đăng nhập không tồn tại",
      "SESSION_NOT_FOUND"
    );
  }

  if (existingSession.Status === STATUS.REVOKED) {
    throw AppError.validation(
      "Phiên đăng nhập đã được thu hồi trước đó",
      "SESSION_ALREADY_REVOKED"
    );
  }

  if (existingSession.Status === STATUS.INACTIVE) {
    throw AppError.validation(
      "Phiên đăng nhập đã bị vô hiệu hóa",
      "SESSION_ALREADY_INACTIVE"
    );
  }

  if (existingSession.ExpiresAt && existingSession.ExpiresAt < new Date()) {
    throw AppError.validation("Phiên đăng nhập đã hết hạn", "SESSION_EXPIRED");
  }

  const isRevoked = await userSessionDb.revokeSessionById(sessionId);

  if (!isRevoked) {
    throw AppError.internal(
      "Không thể thu hồi phiên đăng nhập",
      "REVOKE_FAILED"
    );
  }
  if(isRevoked){
    await prisma.user_device.updateMany({
      where: {
        DeviceId: existingSession.DeviceId || "",
        Status: { in: [STATUS.ACTIVE, STATUS.INACTIVE] },
      },
      data: {
        Status: STATUS.DELETED,
      },
    });
  }

  return ResponseHelper.success(null, "Thu hồi phiên đăng nhập thành công");
};

export const listAllUserDevices2 = async (
  req: QueryRequest<GetUserDevicesRequest> & AuthOnlyRequest
) => {
  try {
    const { pagination, filters: rawFilters } =
      extractListQueryParams<GetUserDevicesRequest>(req.query);
    const userId = req.user.id;
    const filters = {
      ...rawFilters,
      Status: (rawFilters as any).Status || (rawFilters as any).status,
    };

    const { data, total } = await userSessionDb.findUserDevicesWithPagination(
      userId,
      {
        ...filters,
        ...pagination,
      }
    );

    return ResponseHelper.paginated(
      data,
      { ...pagination, total },
      "Lấy danh sách thiết bị của người dùng thành công"
    );
  } catch (error) {
    console.error("[DeviceService] listAllDevices error:", error);
    throw AppError.internal(
      "LIST_USER_DEVICES_ERROR",
      "Không thể lấy danh sách thiết bị người dùng"
    );
  }
};

export const listAllUserDevices = async (
  req: QueryRequest<GetUserDevicesRequest> & AuthOnlyRequest
) => {
  try {
    const { pagination, filters: rawFilters } =
      extractListQueryParams<GetUserDevicesRequest>(req.query);

    const filters = {
      ...rawFilters,
      Status: (rawFilters as any).Status || (rawFilters as any).status,
    };

    const { data, total } = await userSessionDb.findUserDevicesWithPagination(
      req.user.id,
      {
        ...filters,
        ...pagination,
      }
    );

    return ResponseHelper.paginated(
      data,
      { ...pagination, total },
      "Lấy danh sách thiết bị của người dùng thành công"
    );
  } catch (error) {
    console.error("[DeviceService] listAllDevices error:", error);
    throw AppError.internal(
      "LIST_USER_DEVICES_ERROR",
      "Không thể lấy danh sách thiết bị người dùng"
    );
  }
};

export const revokeSessionWith2FA = async (
  req: AuthWithBody<{
    deviceId: string;
    method?: string;
    provider?: string;
    code?: string;
    token?: string;
    value?: string;
  }>
) => {
  try {
    const userId = req.user.id;
    const { deviceId, method, provider, code, token, value } = req.body;
    const currentDeviceId = req.cookies?.deviceId;

    if (deviceId === currentDeviceId) {
      throw new AppError("Không thể thu hồi phiên của thiết bị hiện tại", 400);
    }

    const session = await prisma.user_session.findFirst({
      where: {
        DeviceId: deviceId,
        UserId: BigInt(userId),
        Status: STATUS.ACTIVE,
      },
    });

    if (!session) {
      throw new AppError(
        "Không tìm thấy phiên đăng nhập cho thiết bị này",
        404
      );
    }

    const status = await get2FAStatus({ user: { id: userId } } as any);
    const is2FAEnabled = status.data?.enabled;

    if (is2FAEnabled) {
      if (
        !method ||
        (method !== "authenticator" && (!code || !token)) ||
        (method === "authenticator" && !code)
      ) {
        throw new AppError("Vui lòng xác minh 2FA để thu hồi thiết bị", 400);
      }

      const user = await prisma.users.findUnique({
        where: { Id: BigInt(userId) },
      });
      if (!user) {
        throw new AppError("Không tìm thấy người dùng", 404);
      }

      await verifyLogin({
        user: { id: userId, email: user.Email },
        body: {
          method,
          provider,
          value: value || user.Email,
          code,
          token,
        },
      } as any);
    }

    const updateResult = await prisma.user_session.updateMany({
      where: {
        DeviceId: deviceId,
        UserId: BigInt(userId),
        Status: STATUS.ACTIVE,
      },
      data: {
        Status: STATUS.DELETED,
        RevokedOn: new Date(),
      },
    });

    return ResponseHelper.success(
      null,
      "Thu hồi phiên đăng nhập trên thiết bị khác thành công"
    );
  } catch (error) {
    console.error("Error in revokeSessionWith2FA", {
      error: (error as Error).message,
      stack: (error as Error).stack,
      userId: req.user?.id,
      deviceId: req.body?.deviceId,
    });
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("An unexpected error occurred", 500);
  }
};
