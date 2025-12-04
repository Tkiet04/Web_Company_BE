import prisma from "../config/prisma.config";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import { generateId } from "../utils/id.generator";
import { BaseListRequest } from "../types/request";
import { GetUserDevicesRequest } from "../types/request/device";

export const findDeviceById = async (deviceId: string, userId: string) => {
  return prisma.user_device.findFirst({
    where: { Id: BigInt(deviceId), UserId: BigInt(userId) },
  });
};

export const upsertDevice = async ({
  deviceId,
  deviceType,
  appName,
  userId,
  createdBy,
}: {
  deviceId: string;
  deviceType?: string;
  appName?: string;
  userId: string;
  createdBy?: string;
}) => {
  const id = generateId();
  const device = await prisma.user_device.findFirst({
    where: { DeviceId: deviceId, UserId: BigInt(userId) },
  });
  if (device) {
    if (device.Status === STATUS.DELETED) {
      await prisma.user_device.update({
        where: { Id: device.Id },
        data: { Status: STATUS.INACTIVE },
      });
    }
    return device;
  }
  return prisma.user_device.create({
    data: {
      Id: BigInt(id),
      UserId: BigInt(userId),
      DeviceId: deviceId,
      DeviceType: deviceType || null,
      AppName: appName || null,
      Status: STATUS.INACTIVE,
      CreatedBy: createdBy || null,
    },
  });
};

export const createDevice = async (
  deviceId: string,
  userId: number,
  deviceType: string,
  appName: string
) => {
  const id = generateId();
  return prisma.user_device.create({
    data: {
      Id: BigInt(id),
      DeviceId: deviceId,
      UserId: userId,
      DeviceType: deviceType,
      AppName: appName,
      Status: STATUS.ACTIVE,
    },
  });
};

export const findActiveDevicesByUserId = async (userId: string) => {
  const result = await prisma.user_device.findMany({
    where: { UserId: BigInt(userId), Status: { not: STATUS.DELETED } },
    select: {
      DeviceId: true,
      DeviceType: true,
      AppName: true,
      CreatedOn: true,
      Status: true,
    },
    orderBy: { CreatedOn: "desc" },
  });

  return {
    data: result.map((item) => ({
      deviceId: item.DeviceId,
      deviceType: item.DeviceType,
      appName: item.AppName,
      status: item.Status,
      createdOn: item.CreatedOn,
    })),
  };
};

export const findActiveDeviceByUserIdAndDeviceId = async (
  userId: string,
  deviceId: string
) => {
  return prisma.user_device.findFirst({
    where: {
      UserId: BigInt(userId),
      DeviceId: deviceId,
      Status: { in: [STATUS.ACTIVE, STATUS.INACTIVE] },
      NOT: { Status: STATUS.DELETED },
    },
  });
};


export const updateDeviceStatusByUserIdAndDeviceId = async (
  deviceId: string,
  status: string,
  userId: string,
  revokeBy?: string
) => {
  await prisma.user_session.updateMany({
    where: {
      DeviceId: deviceId,
      UserId: BigInt(userId),
      Status: STATUS.ACTIVE,
    },
    data: {
      Status: STATUS.REVOKED,
      RevokedOn: new Date(),
    },
  });
  const device = await prisma.user_device.findFirst({
    where: { DeviceId: deviceId, UserId: BigInt(userId) },
  });
  if (device) {
    await prisma.user_device.update({
      where: { Id: device.Id },
      data: { Status: status, CreatedBy: revokeBy },
    });
  }
  return device;
};

export const markDeviceAsTrustedByDeviceId = async (
  deviceId: string,
  userId: string
) => {
  const device = await prisma.user_device.findFirst({
    where: { DeviceId: deviceId, UserId: BigInt(userId) },
  });
  if (device) {
    await prisma.user_device.update({
      where: { Id: device.Id },
      data: { Status: STATUS.ACTIVE },
    });
  }
  return device;
};

export const findAllDevicesByUserId = async ({
  userId,
  pageNum = 1,
  pageSize = 10,
  search = "",
  sortBy = "CreatedOn",
  sortDirection = "desc",
  status,
  ...filters
}: any) => {
  const where: any = {
    UserId: BigInt(userId),
    Status: { not: STATUS.DELETED },
    ...(status ? { Status: status } : {}),
    ...(search
      ? {
          OR: [
            { DeviceId: { contains: search, mode: "insensitive" } },
            { DeviceType: { contains: search, mode: "insensitive" } },
            { AppName: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...filters,
  };
  const total = await prisma.user_device.count({ where });
  const data = await prisma.user_device.findMany({
    where,
    select: {
      DeviceId: true,
      DeviceType: true,
      AppName: true,
      CreatedOn: true,
      Status: true,
    },
    orderBy: { [sortBy]: sortDirection },
    skip: (pageNum - 1) * pageSize,
    take: pageSize,
  });
  const result = data.map((item) => ({
    deviceId: item.DeviceId,
    deviceType: item.DeviceType,
    appName: item.AppName,
    status: item.Status,
    createdOn: item.CreatedOn,
  }));
  return { data: result, total };
};

export const getDeviceCountGroupedByUser = async (
  req: BaseListRequest
): Promise<{
  data: {
    UserId: string;
    UserName: string | null;
    DisplayName: string | null;
    Email: string;
    Status: string;
    TotalDevice: number;
  }[];
  pageNum: number;
  pageSize: number;
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    sortBy = "DisplayName",
    sortDirection = "asc",
    status,
  } = req;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const safeSortField = ["DisplayName", "Email"].includes(sortBy)
    ? `u."${sortBy}"`
    : `u."DisplayName"`;

  const safeSortDirection =
    sortDirection.toLowerCase() === DEFAULT_PAGINATION.sortDirectionDesc ? "DESC" : "ASC";

  const whereConditions: string[] = [`u."Status" != '${STATUS.DELETED}'`];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
        LOWER(u."DisplayName") LIKE LOWER('${term}')
        OR LOWER(u."Email") LIKE LOWER('${term}')
      )`);
  }

  let statusList: string[] | undefined = undefined;
  if (status) {
    statusList = status.split(",").map((s) => s.trim());
  }

  if (statusList) {
    const statuses = statusList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`u."Status" IN (${statuses})`);
  } else if (typeof status === "string" && status.trim()) {
    whereConditions.push(`u."Status" = '${status.trim()}'`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const rawData = await prisma.$queryRawUnsafe<
    {
      UserId: bigint;
      UserName: string | null;
      DisplayName: string | null;
      Email: string;
      Status: string;
      TotalDevice: number;
    }[]
  >(`
      SELECT 
        u."Id" AS "UserId",
        u."UserName",
        u."DisplayName",
        u."Email",
        u."Status",
        COUNT(ud."Id") AS "TotalDevice"
      FROM "identity"."users" u
      LEFT JOIN "identity"."user_device" ud 
        ON u."Id" = ud."UserId" AND (ud."Status" = '${STATUS.ACTIVE}' OR ud."Status" = '${STATUS.INACTIVE}')
      ${whereClause}
      GROUP BY u."Id", u."DisplayName", u."Email", u."Status"
      ORDER BY ${safeSortField} ${safeSortDirection}
      OFFSET ${offset}
      LIMIT ${limit};
    `);

  const totalResult = await prisma.$queryRawUnsafe<{ count: number }[]>(`
      SELECT COUNT(*)::int as count
      FROM (
        SELECT u."Id"
        FROM "identity"."users" u
        LEFT JOIN "identity"."user_device" ud 
          ON u."Id" = ud."UserId" AND (ud."Status" = '${STATUS.ACTIVE}' OR ud."Status" = '${STATUS.INACTIVE}')
        ${whereClause}
        GROUP BY u."Id"
      ) AS subquery;
    `);

  const total = totalResult?.[0]?.count || 0;

  const data = rawData.map((item) => ({
    ...item,
    UserId: item.UserId.toString(),
    TotalDevice: Number(item.TotalDevice),
  }));

  return {
    data,
    pageNum,
    pageSize,
    total,
  };
};

export const getUserActiveDevices = async (username: string) => {
  const normalizedUsername = username.toLowerCase();
  const user = await prisma.users.findFirst({
    where: { UserName: normalizedUsername },
    select: {
      Id: true,
    },
  });

  if (!user) {
    return [];
  }
  return prisma.$queryRawUnsafe<
    {
      Id: bigint;
      DeviceType: string | null;
      AppName: string | null;
      Status: string;
      IpAddress: string | null;
      LastAccessedOn: Date | null;
      UserId?: bigint;
      SessionId?: bigint;
    }[]
  >(
    `
      SELECT 
        ud."Id",
        ud."DeviceType",
        ud."DeviceId",
        ud."AppName",
        ud."Status",
        us."IpAddress",
        us."LastAccessedOn",
        ud."UserId",
        us."Id" AS "SessionId"
      FROM 
        identity.user_device ud
      LEFT JOIN (
        SELECT 
          "Id",
          "UserId",
          "IpAddress",
          "LastAccessedOn",
          ROW_NUMBER() OVER (PARTITION BY "UserId" ORDER BY "LastAccessedOn" DESC) AS rn
        FROM 
          identity.user_session
        WHERE 
          "Status" = '${STATUS.ACTIVE}'
      ) us 
        ON ud."UserId" = us."UserId" AND us.rn = 1
      WHERE 
        ud."Status" = '${STATUS.ACTIVE}'
        AND ud."UserId" = ${user.Id};
      `
  );
};

export const getUserActiveDevicesWithPagination = async (
  username: string,
  req: GetUserDevicesRequest
): Promise<{
  data: {
    id: string;
    deviceId: string;
    deviceType: string | null;
    appName: string | null;
    status: string;
    ipAddress: string | null;
    lastAccessedOn: Date | null;
    userId: string;
    sessionId: string | null;
    createdOn: Date;
  }[];
  pageNum: number;
  pageSize: number;
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search = "",
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirectionDesc,
    status = "",
    deviceType = "",
    appName = "",
  } = req;

  const normalizedUsername = username.toLowerCase();
  const user = await prisma.users.findFirst({
    where: { UserName: normalizedUsername },
    select: { Id: true },
  });

  if (!user) {
    return {
      data: [],
      pageNum,
      pageSize,
      total: 0,
    };
  }

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  // Build where conditions
  const whereConditions: string[] = [
    `ud."UserId" = ${user.Id}`,
    `ud."Status" != '${STATUS.DELETED}'`,
  ];

  let normalizedStatus: string[] | undefined = undefined;
  if (Array.isArray(status)) {
    normalizedStatus = status
      .map((s) => s.trim())
      .filter((s) => s && s !== STATUS.DELETED);
  } else if (typeof status === "string" && status.trim() !== "") {
    normalizedStatus = status
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && s !== STATUS.DELETED);
  }

  if (normalizedStatus) {
    const statuses = normalizedStatus.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`ud."Status" IN (${statuses})`);
  }

  // Add device type filter
  if (deviceType && deviceType.trim()) {
    whereConditions.push(
      `LOWER(ud."DeviceType") LIKE LOWER('%${deviceType.trim()}%')`
    );
  }

  // Add app name filter
  if (appName && appName.trim()) {
    whereConditions.push(
      `LOWER(ud."AppName") LIKE LOWER('%${appName.trim()}%')`
    );
  }

  // Add search functionality
  if (search && search.trim()) {
    const searchTerm = `%${search.trim()}%`;
    whereConditions.push(`(
            LOWER(ud."DeviceType") LIKE LOWER('${searchTerm}') OR
            LOWER(ud."AppName") LIKE LOWER('${searchTerm}') OR
            LOWER(ud."DeviceId") LIKE LOWER('${searchTerm}')
        )`);
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  // Validate and set sort field - map frontend field names to database column names
  const sortFieldMapping: Record<string, string> = {
    createdOn: "CreatedOn",
    deviceType: "DeviceType",
    appName: "AppName",
    status: "Status",
    lastAccessedOn: "LastAccessedOn",
  };

  const dbSortField = sortFieldMapping[sortBy] || "CreatedOn";
  const safeSortField = `ud."${dbSortField}"`;
  const safeSortDirection =
    sortDirection.toLowerCase() === DEFAULT_PAGINATION.sortDirectionDesc ? "DESC" : "ASC";

  // Get paginated data
  const rawData = await prisma.$queryRawUnsafe<
    {
      Id: bigint;
      DeviceId: string;
      DeviceType: string | null;
      AppName: string | null;
      Status: string;
      IpAddress: string | null;
      LastAccessedOn: Date | null;
      UserId: bigint;
      SessionId: bigint | null;
      CreatedOn: Date;
    }[]
  >(`
        SELECT 
            ud."Id",
            ud."DeviceId",
            ud."DeviceType",
            ud."AppName",
            ud."Status",
            us."IpAddress",
            us."LastAccessedOn",
            ud."UserId",
            us."Id" AS "SessionId",
            ud."CreatedOn"
        FROM 
            identity.user_device ud
        LEFT JOIN (
            SELECT 
                "Id",
                "UserId",
                "DeviceId",
                "IpAddress",
                "LastAccessedOn",
                ROW_NUMBER() OVER (PARTITION BY "UserId", "DeviceId" ORDER BY "LastAccessedOn" DESC) AS rn
            FROM 
                identity.user_session
            WHERE 
                "Status" = '${STATUS.ACTIVE}' OR "Status" = '${STATUS.INACTIVE}'
        ) us 
            ON ud."UserId" = us."UserId" AND ud."DeviceId" = us."DeviceId" AND us.rn = 1
        ${whereClause}
        ORDER BY ${safeSortField} ${safeSortDirection}
        LIMIT ${limit} OFFSET ${offset};
    `);

  // Get total count
  const totalResult = await prisma.$queryRawUnsafe<{ count: number }[]>(`
        SELECT COUNT(*)::int as count
        FROM identity.user_device ud
        ${whereClause};
    `);

  const total = totalResult?.[0]?.count || 0;

  // Transform data
  const data = rawData.map((item) => ({
    id: item.Id.toString(),
    deviceId: item.DeviceId,
    deviceType: item.DeviceType,
    appName: item.AppName,
    status: item.Status,
    ipAddress: item.IpAddress,
    lastAccessedOn: item.LastAccessedOn,
    userId: item.UserId.toString(),
    sessionId: item.SessionId?.toString() || null,
    createdOn: item.CreatedOn,
  }));

  return {
    data,
    pageNum,
    pageSize,
    total,
  };
};

export const findActiveDeviceByDeviceId = async (deviceId: string) => {
  return prisma.user_device.findFirst({
    where: {
      DeviceId: deviceId,
      Status: {
        in: [STATUS.ACTIVE, STATUS.INACTIVE],
      },
    },
  });
};
