import prisma from "../config/prisma.config";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import {
  UserWithSessionCountRow,
  UserSessionResult,
} from "../types/response/userSession";
import { Prisma } from "@prisma/client";
import { GetUserDevicesRequest } from "../types/request/userSession";

export async function revokeAllSessions(userId: bigint) {
  await prisma.user_session.updateMany({
    where: {
      UserId: userId,
      Status: STATUS.ACTIVE,
      RevokedOn: null,
      ExpiresAt: { gt: new Date() },
      NOT: { Status: STATUS.DELETED },
    },
    data: {
      RevokedOn: new Date(),
      Status: STATUS.REVOKED,
    },
  });
}

export async function createSessionDb({
  sessionId,
  userId,
  sessionToken,
  refreshToken,
  deviceInfo,
  ipAddress,
  userAgent,
  deviceId,
  expiresAt,
  createdBy,
}: {
  sessionId: string;
  userId: string;
  sessionToken: string;
  refreshToken: string;
  deviceInfo: string;
  ipAddress: string;
  userAgent: string;
  deviceId: string;
  expiresAt: Date;
  createdBy: string;
}) {
  await prisma.user_session.create({
    data: {
      Id: BigInt(sessionId),
      UserId: BigInt(userId),
      SessionToken: sessionToken,
      RefreshToken: refreshToken,
      DeviceInfo: deviceInfo.substring(0, 500),
      IpAddress: ipAddress,
      UserAgent: userAgent.substring(0, 1000),
      ExpiresAt: expiresAt,
      LastAccessedOn: new Date(),
      Status: STATUS.ACTIVE,
      CreatedOn: new Date(),
      CreatedBy: createdBy,
      DeviceId: deviceId,
    },
  });
}

export async function findActiveSessionByToken(sessionToken: string) {
  return prisma.user_session.findFirst({
    where: {
      SessionToken: sessionToken,
      Status: STATUS.ACTIVE,
      NOT: { Status: STATUS.DELETED },
    },
  });
}

export async function findDeletedSessionToken(sessionToken: string) {
  return prisma.user_session.findFirst({
    where: {
      SessionToken: sessionToken,
      Status: STATUS.DELETED,
    },
  });
}

export async function findDeletedSessionTokenByRefreshToken(
  refreshToken: string
) {
  return prisma.user_session.findFirst({
    where: {
      RefreshToken: refreshToken,
      Status: { in: [STATUS.DELETED, STATUS.REVOKED] },
    },
  });
}

export async function findRevokedSessionTokenByRefreshToken(
  refreshToken: string
) {
  return prisma.user_session.findFirst({
    where: {
      RefreshToken: refreshToken,
      Status: STATUS.DELETED,
    },
  });
}

export async function updateSessionLastAccessed(sessionId: bigint) {
  return prisma.user_session.update({
    where: { Id: sessionId },
    data: { LastAccessedOn: new Date() },
  });
}

export async function findActiveSessionByTokenAndRefreshToken(
  sessionToken: string,
  refreshToken: string
) {
  return prisma.user_session.findFirst({
    where: {
      SessionToken: sessionToken,
      RefreshToken: refreshToken,
      Status: STATUS.ACTIVE,
      NOT: { Status: STATUS.DELETED },
    },
  });
}

export async function updateSessionStatusByTokenOrUserId({
  sessionToken,
  userId,
  status,
}: {
  sessionToken: string;
  userId?: string;
  status: string;
}) {
  const whereClause: any = {
    SessionToken: sessionToken,
    Status: STATUS.ACTIVE,
    NOT: { Status: STATUS.DELETED },
  };
  if (userId) whereClause.UserId = BigInt(userId);
  return prisma.user_session.updateMany({
    where: whereClause,
    data: {
      Status: status,
      RevokedOn: new Date(),
    },
  });
}

export async function updateSessionStatusByRefreshTokenOrUserId({
  refreshToken,
  userId,
  status,
}: {
  refreshToken: string;
  userId?: string;
  status: string;
}) {
  const whereClause: any = {
    RefreshToken: refreshToken,
    Status: STATUS.ACTIVE,
    NOT: { Status: STATUS.DELETED },
  };
  if (userId) whereClause.UserId = BigInt(userId);
  return prisma.user_session.updateMany({
    where: whereClause,
    data: {
      Status: status,
      RevokedOn: new Date(),
    },
  });
}

export async function updateSessionStatusByUserId(
  userId: string,
  status: string
) {
  return prisma.user_session.updateMany({
    where: {
      UserId: BigInt(userId),
      Status: STATUS.ACTIVE,
      NOT: { Status: STATUS.EXPIRED },
    },
    data: {
      Status: status,
      RevokedOn: new Date(),
    },
  });
}

export async function findActiveSessionsByUserId(userId: string) {
  return prisma.user_session.findMany({
    where: {
      UserId: BigInt(userId),
      Status: STATUS.ACTIVE,
      ExpiresAt: {
        gt: new Date(),
      },
      NOT: { Status: STATUS.DELETED },
    },
    select: {
      Id: true,
      DeviceInfo: true,
      IpAddress: true,
      UserAgent: true,
      CreatedOn: true,
      LastAccessedOn: true,
      ExpiresAt: true,
    },
    orderBy: {
      LastAccessedOn: "desc",
    },
  });
}

export async function cleanupExpiredSessionsDb() {
  await prisma.user_session.updateMany({
    where: {
      OR: [
        {
          ExpiresAt: {
            lt: new Date(),
          },
        },
        {
          Status: STATUS.INACTIVE,
        },
      ],
      NOT: { Status: STATUS.DELETED },
    },
    data: {
      Status: STATUS.DELETED,
    },
  });
}

export interface ListOpts {
  limit: number;
  offset: number;
  search?: string;
  statuses?: string[];
  hasSessionsOnly?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export async function countUsersWithSessionCount({
  search = "",
  statuses = [],
  hasSessionsOnly = false,
}: Omit<ListOpts, "limit" | "offset">): Promise<number> {
  const like = `%${search}%`;
  const havingClauses: Prisma.Sql[] = [];
  if (hasSessionsOnly) havingClauses.push(Prisma.sql`COUNT(us."Id") > 0`);
  const havingSql = havingClauses.length
    ? Prisma.sql`HAVING ${Prisma.join(havingClauses, " AND ")}`
    : Prisma.empty;

  if (statuses.length > 0 || hasSessionsOnly) {
    const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count
      FROM (
        SELECT u."Id"
        FROM "identity"."users" u
        INNER JOIN "identity"."user_session" us
          ON us."UserId" = u."Id"
         AND us."Status" != '${STATUS.DELETED}'
        WHERE u."Status" != '${STATUS.DELETED}'
          ${
            search
              ? Prisma.sql`AND (
                u."DisplayName" ILIKE ${like}
                OR u."Email"       ILIKE ${like}
              )`
              : Prisma.empty
          }
        GROUP BY u."Id"
        ${havingSql}
      ) sub;
    `;
    return count;
  }

  const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
    SELECT COUNT(*)::int AS count
    FROM "identity"."users" u
    WHERE u."Status" != 'DEL'
      ${
        search
          ? Prisma.sql`AND (
            u."DisplayName" ILIKE ${like}
            OR u."Email"       ILIKE ${like}
          )`
          : Prisma.empty
      }
  `;
  return count;
}

export async function listUsersWithSessionCount({
  limit,
  offset,
  search = "",
  statuses = [],
  hasSessionsOnly = false,
  sortBy = DEFAULT_PAGINATION.sortBy,
  sortOrder = DEFAULT_PAGINATION.sortDirectionDesc,
}: ListOpts): Promise<UserWithSessionCountRow[]> {
  const like = `%${search}%`;
  const activeCase = Prisma.sql`
    CASE
      WHEN us."Status" = 'ACT'
        AND us."ExpiresAt" > NOW()
        AND us."RevokedOn" IS NULL
      THEN 1
    END
  `;

  const joinSql = hasSessionsOnly
    ? Prisma.sql`
        INNER JOIN "identity"."user_session" us
          ON us."UserId" = u."Id"
         AND us."Status" != '${STATUS.DELETED}'
      `
    : Prisma.sql`
        LEFT JOIN "identity"."user_session" us
          ON us."UserId" = u."Id"
         AND us."Status" != '${STATUS.DELETED}'
      `;

  const havingClauses: Prisma.Sql[] = [];
  if (statuses.includes(STATUS.ACTIVE) && !statuses.includes(STATUS.INACTIVE)) {
    havingClauses.push(Prisma.sql`COUNT(${activeCase}) > 0`);
  } else if (statuses.includes(STATUS.INACTIVE) && !statuses.includes(STATUS.ACTIVE)) {
    havingClauses.push(Prisma.sql`COUNT(${activeCase}) = 0`);
  }
  if (hasSessionsOnly) {
    havingClauses.push(Prisma.sql`COUNT(us."Id") > 0`);
  }
  const havingSql = havingClauses.length
    ? Prisma.sql`HAVING ${Prisma.join(havingClauses, " AND ")}`
    : Prisma.empty;

  const fieldMap: Record<string, Prisma.Sql> = {
    displayName: Prisma.sql`u."DisplayName"`,
    email: Prisma.sql`u."Email"`,
    CreatedOn: Prisma.sql`u."CreatedOn"`,
  };
  const orderField = fieldMap[sortBy] ?? fieldMap.CreatedOn;
  const orderDir = sortOrder === "asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;

  return prisma.$queryRaw<UserWithSessionCountRow[]>`
    SELECT
      u."Id",
      u."DisplayName",
      u."Email",
      COUNT(us."Id")::int       AS "TotalSessions",
      COUNT(${activeCase})::int AS "ActiveSessions"
    FROM "identity"."users" u
    ${joinSql}
    WHERE u."Status" != '${STATUS.DELETED}'
      ${
        search
          ? Prisma.sql`AND (
              u."DisplayName" ILIKE ${like}
              OR u."Email"       ILIKE ${like}
            )`
          : Prisma.empty
      }
    GROUP BY u."Id", u."DisplayName", u."Email"
    ${havingSql}
    ORDER BY ${orderField} ${orderDir}
    LIMIT  ${limit}
    OFFSET ${offset};
  `;
}

export async function countUserSessionsByUserId(
  userId: string,
  statuses?: string[]
): Promise<number> {
  let statusFilter: Prisma.Sql = Prisma.empty;
  if (statuses?.length) {
    statusFilter = Prisma.sql`
      AND us."Status" IN (${Prisma.join(
        statuses.map((s) => Prisma.sql`${s}`),
        ","
      )})
    `;
  }
  const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
    SELECT COUNT(*)::int AS count
    FROM "identity"."user_session" us
    WHERE us."UserId" = ${BigInt(userId)}
      AND us."Status" != ${STATUS.DELETED}
      ${statusFilter}
  `;
  return count;
}

export async function listUserSessionsByUserIdPaginated(opts: {
  userId: string;
  limit: number;
  offset: number;
  statuses?: string[];
  sortBy?: typeof DEFAULT_PAGINATION.sortBy | "deviceType";
  sortOrder?: typeof DEFAULT_PAGINATION.sortDirectionAsc | typeof DEFAULT_PAGINATION.sortDirectionDesc;
}): Promise<UserSessionResult[]> {
  const {
    userId,
    limit,
    offset,
    statuses,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortOrder = DEFAULT_PAGINATION.sortDirectionDesc,
  } = opts;

  let statusFilter: Prisma.Sql = Prisma.empty;
  if (statuses?.length) {
    statusFilter = Prisma.sql`
      AND us."Status" IN (${Prisma.join(
        statuses.map((s) => Prisma.sql`${s}`),
        ","
      )})
    `;
  }

  const orderField =
    sortBy === "deviceType"
      ? Prisma.sql`ud."DeviceType"`
      : Prisma.sql`us."CreatedOn"`;
  const orderDir =
    sortOrder.toUpperCase() === DEFAULT_PAGINATION.sortDirectionAsc ? Prisma.sql`ASC` : Prisma.sql`DESC`;

  const raw = await prisma.$queryRaw<UserSessionResult[]>`
    SELECT
      us."Id",
      us."SessionToken",
      us."DeviceInfo",
      us."IpAddress",
      us."UserAgent",
      us."ExpiresAt",
      us."LastAccessedOn",
      us."RevokedOn",
      us."Status",
      us."CreatedOn",
      us."DeviceId",
      ud."DeviceType",
      ud."AppName"
    FROM "identity"."user_session" us

    LEFT JOIN LATERAL (
      SELECT "DeviceType", "AppName"
      FROM "identity"."user_device" ud2
      WHERE ud2."DeviceId" = us."DeviceId"
      ORDER BY ud2."CreatedOn" DESC
      LIMIT 1
    ) ud ON true

    WHERE us."UserId" = ${BigInt(userId)}
      ${statusFilter}
    ORDER BY ${orderField} ${orderDir}
    LIMIT  ${limit}
    OFFSET ${offset};
  `;
  return raw;
}

export async function revokeSessionById(sessionId: string) {
  const result = await prisma.user_session.updateMany({
    where: {
      Id: BigInt(sessionId),
      Status: STATUS.ACTIVE,
      RevokedOn: null,
      ExpiresAt: { gt: new Date() },
      NOT: { Status: STATUS.DELETED },
    },
    data: {
      RevokedOn: new Date(),
      Status: STATUS.REVOKED,
    },
  });

  return result.count > 0;
}

export async function findSessionById(sessionId: string) {
  return prisma.user_session.findFirst({
    where: {
      Id: BigInt(sessionId),
      NOT: { Status: STATUS.DELETED },
    },
  });
}

export const findUserDevicesWithPagination = async (
  userId: string,
  req: GetUserDevicesRequest
): Promise<{
  data: {
    DeviceId: string;
    DeviceType: string | null;
    AppName: string | null;
    Status: string;
    CreatedOn: Date;
    LastAccessedOn: Date | null;
    IpAddress: string | null;
  }[];
  pageNum: number;
  pageSize: number;
  total: number;
}> => {
  const uid = BigInt(userId);

  const {
    pageNum = 1,
    pageSize = 10,
    search = "",
    Status = "",
    DeviceType = "",
    AppName = "",
    sortBy = "LastAccessedOn",
    sortDirection = DEFAULT_PAGINATION.sortDirectionDesc,
  } = req;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [
    `d."UserId" = ${uid}`,
    `d."Status" != '${STATUS.DELETED}'`,
    `s."Status" != '${STATUS.DELETED}'`,
  ];

  if (Status) {
    const statuses = Status.split(",")
      .map((s) => `'${s.trim()}'`)
      .join(", ");
    whereConditions.push(`s."Status" IN (${statuses})`);
  }

  if (DeviceType) {
    whereConditions.push(
      `LOWER(d."DeviceType") LIKE LOWER('%${DeviceType.trim()}%')`
    );
  }

  if (AppName) {
    whereConditions.push(
      `LOWER(d."AppName") LIKE LOWER('%${AppName.trim()}%')`
    );
  }

  if (search) {
    const s = `%${search.trim()}%`;
    whereConditions.push(`(
        LOWER(d."DeviceType") LIKE LOWER('${s}') OR
        LOWER(d."AppName") LIKE LOWER('${s}')
      )`);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(" AND ")}`
    : "";

  const sortFieldMapping: Record<string, string> = {
    createdon: `s."CreatedOn"`,
    devicetype: `d."DeviceType"`,
    appname: `d."AppName"`,
    status: `s."Status"`,
    lastaccessedon: `s."LastAccessedOn"`,
  };

  const sortByKey = (sortBy || "").toLowerCase();
  const safeSortField = sortFieldMapping[sortByKey] || `s."LastAccessedOn"`;
  const safeSortDirection =
    sortDirection.toLowerCase() === DEFAULT_PAGINATION.sortDirectionAsc ? "ASC" : "DESC";

  const rawData = await prisma.$queryRawUnsafe<
    {
      DeviceId: string;
      DeviceType: string | null;
      AppName: string | null;
      Status: string;
      CreatedOn: Date;
      LastAccessedOn: Date | null;
      IpAddress: string | null;
    }[]
  >(
    `
      SELECT 
        d."DeviceId",
        d."DeviceType",
        d."AppName",
        s."Status",
        s."CreatedOn",
        s."LastAccessedOn",
        s."IpAddress"
      FROM identity.user_device d
      JOIN identity.user_session s ON s."DeviceId" = d."DeviceId"
      ${whereClause}
      ORDER BY ${safeSortField} ${safeSortDirection}
      LIMIT ${limit} OFFSET ${offset};
    `
  );

  const totalResult = await prisma.$queryRawUnsafe<{ count: number }[]>(
    `
      SELECT COUNT(*)::int AS count
      FROM identity.user_device d
      JOIN identity.user_session s ON s."DeviceId" = d."DeviceId"
      ${whereClause};
    `
  );

  return {
    data: rawData,
    pageNum,
    pageSize,
    total: totalResult?.[0]?.count || 0,
  };
};
