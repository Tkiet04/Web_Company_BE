import { generateId } from "../utils/id.generator";
import { convertBigIntToString } from "../utils/bigint";
import { CreateSessionRequest } from "../types/request/auth";

import { STATUS } from "../constant";
import {
  cleanupExpiredSessionsDb,
  createSessionDb,
  findActiveSessionByToken,
  findActiveSessionByTokenAndRefreshToken,
  findActiveSessionsByUserId,
  revokeAllSessions,
  updateSessionLastAccessed,
  updateSessionStatusByRefreshTokenOrUserId,
  updateSessionStatusByTokenOrUserId,
  updateSessionStatusByUserId,
} from "../db/userSession.db-prisma";
import { RevokeSessionRequest, ValidateSessionRequest } from "../types/request";
import { RevokeSessionByRefreshToken } from "../types/request/userSession";

/**
 * Creates a new session for a user
 */
export const createSession = async (
  data: CreateSessionRequest
): Promise<void> => {
  const sessionId = generateId();
  const expiresAt = new Date(Date.now() + 40 * 1000); // 40 seconds

  const deviceInfo = data.req.headers["user-agent"] || "Unknown";
  const ipAddress =
    (data.req.headers["x-forwarded-for"] as string)?.split(",")[0] ||
    data.req.socket.remoteAddress ||
    "Unknown";

  await createSessionDb({
    sessionId,
    userId: data.user.Id.toString(),
    sessionToken: data.sessionToken,
    refreshToken: data.refreshToken,
    deviceInfo,
    ipAddress,
    userAgent: deviceInfo,
    deviceId: "",
    expiresAt,
    createdBy: data.user.UserName,
  });
};

export const validateSession = async (
  data: ValidateSessionRequest
): Promise<boolean> => {
  let session;

  if (data.refreshToken) {
    session = await findActiveSessionByTokenAndRefreshToken(
      data.sessionToken,
      data.refreshToken
    );
  } else {
    session = await findActiveSessionByToken(data.sessionToken);
  }

  if (!session) {
    return false;
  }

  // Update last accessed time
  await updateSessionLastAccessed(session.Id);

  return true;
};

export const revokeSession = async (
  data: RevokeSessionRequest
): Promise<void> => {
  await updateSessionStatusByTokenOrUserId({
    sessionToken: data.sessionToken,
    userId: data.userId,
    status: STATUS.INACTIVE,
  });
};

export const revokeSessionByRefreshToken = async (
  data: RevokeSessionByRefreshToken
): Promise<void> => {
  await updateSessionStatusByRefreshTokenOrUserId({
    refreshToken: data.refreshToken,
    userId: data.userId,
    status: STATUS.INACTIVE,
  });
};

export const revokeSessionByUserId = async (userId: string): Promise<void> => {
  await updateSessionStatusByUserId(userId, STATUS.INACTIVE);
};

export const revokeAllUserSessions = async (userId: string): Promise<void> => {
  await revokeAllSessions(BigInt(userId));
};

export const getUserSessions = async (userId: string) => {
  const sessions = await findActiveSessionsByUserId(userId);

  // Convert BigInt values to strings for JSON serialization
  return convertBigIntToString(sessions);
};

export const cleanupExpiredSessions = async (): Promise<void> => {
  await cleanupExpiredSessionsDb();
};
