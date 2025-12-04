import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { generateId } from "../utils/id.generator";
import { convertBigIntToString } from "../utils/bigint";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";
import { AppError } from "../utils/AppError";
import { CustomerGroupItem } from "../types/response";
import { GetAllCustomerGroupRequest, GetCustomerGroupDetailRequest } from "../types/request";

export type CustomerCreateData = {
  name: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  taxCode?: string;
  note?: string;
  contactPerson?: string;
  customerType?: string; // "Business" | "Cá nhân"
  customerGroup: string; // "VIP" | "Khách lẻ"
  debtLimit?: number;
  createdBy: string;
};

export type CustomerUpdateData = Partial<
  Omit<CustomerCreateData, "createdBy" | "customerGroup">
> & {
  customerGroup?: string;
  modifiedBy: string;
};

export type CustomerRankCreateData = {
  code: string;
  description?: string;
  value?: string;
  valueType?: string;
  sequence?: number;
  displayAs?: string;
  canDelete?: boolean;
  canEdit?: boolean;
  createdBy: string;
};

export type CustomerRankUpdateData = Partial<
  Omit<CustomerRankCreateData, "createdBy">
> & {
  modifiedBy: string;
};

export const findAllCustomers = async (params: {
  pageNum: number;
  pageSize: number;
  search?: string;
  customerGroup?: string;
  status?: string;
  sortBy?: string;
  sortDirection?: typeof DEFAULT_PAGINATION.sortDirectionDesc | typeof DEFAULT_PAGINATION.sortDirectionAsc;
}): Promise<{
  data: any[];
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    customerGroup,
    status,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirection,
  } = params;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: string[] = [`c."Status" != '${STATUS.DELETED}'`];

  let statusList: string[] | undefined = undefined;
  if (status) {
    statusList = status.split(",").map((s) => s.trim());
  }

  let customerGroupList: string[] | undefined = undefined;
  if (customerGroup) {
    customerGroupList = customerGroup.split(",").map((s) => s.trim());
  }


  if (statusList && statusList.length > 0) {
    const statuses = statusList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`c."Status" IN (${statuses})`);
  } else if (typeof status === "string" && status.trim()) {
    whereConditions.push(`c."Status" = '${status.trim()}'`);
  }
  if (customerGroupList && customerGroupList.length > 0) {
    const groups = customerGroupList.map((s) => `'${s}'`).join(", ");
    whereConditions.push(`c."CustomerGroup" IN (${groups})`);
  } else if (typeof customerGroup === "string") {
    const trimmedGroup = customerGroup.trim();
    if (trimmedGroup && trimmedGroup !== "Tất cả") {
      whereConditions.push(`c."CustomerGroup" = '${trimmedGroup}'`);
    }
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(c."Name") LIKE LOWER('${term}') OR
      CAST(c."Id" AS TEXT) LIKE '${term}' OR
      LOWER(c."Email") LIKE LOWER('${term}') OR
      LOWER(c."PhoneNumber") LIKE LOWER('${term}')
    )`);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(" AND ")}`
    : "";

  const rows = await prisma.$queryRaw<
    {
      Id: bigint;
      Name: string | null;
      CustomerGroup: string | null;
      PhoneNumber: string | null;
      Email: string | null;
      CreatedOn: Date | null;
    }[]
  >(Prisma.sql`
    SELECT 
      c."Id", c."Name", c."CustomerGroup", c."PhoneNumber", c."Email", c."CreatedOn", c."Status"
    FROM "sales"."customers" c
    ${Prisma.raw(whereClause)}
    ORDER BY c."${Prisma.raw(sortBy)}" ${Prisma.raw(sortDirection)}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count FROM "sales"."customers" c ${whereClause}
  `);
  const total = totalRaw?.[0]?.count || 0;

  return {
    data: convertCustomerResponse(rows.map(convertBigIntToString)),
    total,
  };
};

export const convertCustomerResponse = (customers: any) => {
  return customers.map((customer: any) => {
    return {
      id: customer.Id,
      name: customer.Name,
      phoneNumber: customer.PhoneNumber,
      email: customer.Email,
      address: customer.Address,
      status: customer.Status,
      taxCode: customer.TaxCode,
      debtLimit: customer.DebtLimit,
      note: customer.Note,
      contactPerson: customer.ContactPerson,
      customerType: customer.CustomerType,
      customerGroup: customer.CustomerGroup,
    };
  });
};

export const findCustomerById = async (id: string) => {
  const customer = await prisma.customers.findFirst({
    where: { Id: BigInt(id), Status: { not: STATUS.DELETED } },
  });
  return customer ? transformCustomer(convertBigIntToString(customer)) : null;
};
const transformCustomer = (customer: any) => {
  return {
    id: customer.Id,
    name: customer.Name,
    phoneNumber: customer.PhoneNumber,
    email: customer.Email,
    address: customer.Address,
    status: customer.Status,
    taxCode: customer.TaxCode,
    debtLimit: customer.DebtLimit,
    note: customer.Note,
    contactPerson: customer.ContactPerson,
    customerType: customer.CustomerType,
    customerGroup: customer.CustomerGroup,
  };
};

export const findByEmail = async (email: string) => {
  const row = await prisma.customers.findFirst({
    where: {
      Email: { equals: email, mode: QUERY_CONSTANTS.insensitive },
      Status: { not: STATUS.DELETED },
    },
  });
  return row ? convertBigIntToString(row) : null;
};

export const findByPhone = async (phone: string) => {
  const row = await prisma.customers.findFirst({
    where: {
      PhoneNumber: { equals: phone, mode: QUERY_CONSTANTS.insensitive },
      Status: { not: STATUS.DELETED },
    },
  });
  return row ? convertBigIntToString(row) : null;
};

export const findByTaxCode = async (taxCode: string) => {

  const row = await prisma.customers.findFirst({
    where: { TaxCode: { equals: taxCode, mode: QUERY_CONSTANTS.insensitive }, Status: { not: STATUS.DELETED } },
  });
  return row ? convertBigIntToString(row) : null;
};

export const createCustomer = async (data: CustomerCreateData) => {
  const created = await prisma.customers.create({
    data: {
      Id: BigInt(generateId()),
      Name: data.name,
      PhoneNumber: data.phoneNumber,
      Email: data.email ?? undefined,
      Address: data.address ?? undefined,
      TaxCode: data.taxCode ?? undefined,
      Note: data.note ?? undefined,
      ContactPerson: data.contactPerson ?? undefined,
      CustomerType: data.customerType ?? undefined,
      CustomerGroup: data.customerGroup,
      DebtLimit:
        data.debtLimit !== undefined
          ? new Prisma.Decimal(data.debtLimit)
          : undefined,
      Status: STATUS.ACTIVE,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
    },
  });
  return convertBigIntToString(created);
};

export const updateCustomer = async (id: string, data: CustomerUpdateData) => {
  const updated = await prisma.customers.update({
    where: { Id: BigInt(id) },
    data: {
      Name: data.name ?? undefined,
      PhoneNumber: data.phoneNumber ?? undefined,
      Email: data.email ?? undefined,
      Address: data.address ?? undefined,
      TaxCode: data.taxCode ?? undefined,
      Note: data.note ?? undefined,
      ContactPerson: data.contactPerson ?? undefined,
      CustomerType: data.customerType ?? undefined,
      CustomerGroup: data.customerGroup ?? undefined,
      DebtLimit:
        data.debtLimit !== undefined
          ? new Prisma.Decimal(data.debtLimit)
          : undefined,
      ModifiedBy: data.modifiedBy,
      ModifiedOn: new Date(),
    },
  });
  return convertBigIntToString(updated);
};

export const getOrdersByCustomer = async (customerId: string) => {
  const orders = await prisma.orders.findMany({
    where: { CustomerId: BigInt(customerId) },
    orderBy: { CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc },
  });

  const orderIds = orders.map((o) => o.Id);
  let taxByOrder = new Map<string, number>();
  if (orderIds.length > 0) {
    const raw = await prisma.$queryRawUnsafe<
      { OrderId: string; TotalTax: string }[]
    >(
      `SELECT "OrderId", COALESCE(SUM("Tax"),0)::text as "TotalTax" FROM "sales"."order_detail" WHERE "OrderId" IN (${orderIds
        .map((id) => id.toString())
        .join(",")}) GROUP BY "OrderId"`
    );
    raw.forEach((r) => taxByOrder.set(r.OrderId, Number(r.TotalTax)));
  }

  return orders.map((o) => ({
    id: o.Id.toString(),
    orderDate: o.OrderDate,
    totalAT: o.TotalAT,
    paymentStatus: o.PaymentStatus,
    shippingStatus: o.ShippingStatus,
    status: o.Status,
    tax: taxByOrder.get(o.Id.toString()) ?? 0,
    note: o.Note,
    channel: o.Channel,
    shopId: o.ShopId?.toString() ?? null,
    freight: o.Freight,
  }));
};

export const getQuotationsByCustomer = async (customerId: string) => {
  const quotes = await prisma.quotations.findMany({
    where: { CustomerId: BigInt(customerId) },
    orderBy: { CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc },
  });
  return quotes.map(convertBigIntToString);
};

export const getVatListByCustomer = async (customerId: string) => {
  const c = await prisma.customers.findUnique({
    where: { Id: BigInt(customerId) },
  });
  if (!c) return [];
  return [
    {
      Name: c.Name,
      TaxCode: c.TaxCode,
      Address: c.Address,
      Email: c.Email,
      PhoneNumber: c.PhoneNumber,
    },
  ];
};

export const findCustomerByName = async (name: string) => {
  const customer = await prisma.customers.findFirst({
    where: { Name: { equals: name, mode: QUERY_CONSTANTS.insensitive } },
  });
  return customer ? transformCustomer(convertBigIntToString(customer)) : null;
};

// ==================== CUSTOMER RANK CRUD OPERATIONS ====================

export const findAllCustomerRanks = async (params: {
  pageNum: number;
  pageSize: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortDirection?: typeof DEFAULT_PAGINATION.sortDirectionDesc | typeof DEFAULT_PAGINATION.sortDirectionAsc;
}): Promise<{
  data: any[];
  total: number;
}> => {
  const {
    pageNum = 1,
    pageSize = 10,
    search,
    status,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortDirection = DEFAULT_PAGINATION.sortDirection,
  } = params;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const whereConditions: Prisma.codesWhereInput = {
    Status: { not: STATUS.DELETED },
    CodeTypeId: BigInt(1000002581n) 
  };

  if (status) {
    const statusList = status.split(",").map((s) => s.trim()).filter(Boolean);
    if (statusList.length > 0) {
      whereConditions.Status = { in: statusList };
    }
  }

  if (search && search.trim()) {
    const searchTerm = search.trim();
    whereConditions.OR = [
      { Code: { contains: searchTerm, mode: QUERY_CONSTANTS.insensitive } },
      { Description: { contains: searchTerm, mode: QUERY_CONSTANTS.insensitive } },
      { DisplayAs: { contains: searchTerm, mode: QUERY_CONSTANTS.insensitive } }
    ];
    
    try {
      const idSearch = BigInt(searchTerm);
      whereConditions.OR.push({ Id: { equals: idSearch } });
    } catch {
    }
  }

  const total = await prisma.codes.count({
    where: whereConditions
  });

  const rows = await prisma.codes.findMany({
    where: whereConditions,
    select: {
      Id: true,
      Code: true,
      Description: true,
      Value: true,
      ValueType: true,
      Sequence: true,
      DisplayAs: true,
      CanDelete: true,
      CanEdit: true,
      Status: true,
      CreatedOn: true,
      CreatedBy: true
    },
    orderBy: {
      [sortBy]: sortDirection
    },
    skip: offset,
    take: limit
  });

  return {
    data: convertCustomerRankResponse(rows.map(convertBigIntToString)),
    total,
  };
};

export const convertCustomerRankResponse = (customerRanks: any) => {
  return customerRanks.map((rank: any) => {
    return {
      id: rank.Id,
      code: rank.Code,
      description: rank.Description,
      value: rank.Value,
      valueType: rank.ValueType,
      sequence: rank.Sequence,
      displayAs: rank.DisplayAs,
      canDelete: rank.CanDelete,
      canEdit: rank.CanEdit,
      status: rank.Status,
      createdOn: rank.CreatedOn,
      createdBy: rank.CreatedBy
    };
  });
};

export const findCustomerRankById = async (id: string) => {
  const rank = await prisma.codes.findFirst({
    where: { 
      Id: BigInt(id), 
      Status: { not: STATUS.DELETED },
      CodeTypeId: BigInt(1000002581n) 
    },
    select: {
      Id: true,
      Code: true,
      Description: true,
      Value: true,
      ValueType: true,
      Sequence: true,
      DisplayAs: true,
      CanDelete: true,
      CanEdit: true,
      Status: true,
      CreatedOn: true,
      CreatedBy: true
    }
  });
  return rank ? transformCustomerRank(convertBigIntToString(rank)) : null;
};

const transformCustomerRank = (rank: any) => {
  return {
    id: rank.Id,
    code: rank.Code,
    description: rank.Description,
    value: rank.Value,
    valueType: rank.ValueType,
    sequence: rank.Sequence,
    displayAs: rank.DisplayAs,
    canDelete: rank.CanDelete,
    canEdit: rank.CanEdit,
    status: rank.Status,
    createdOn: rank.CreatedOn,
    createdBy: rank.CreatedBy
  };
};

export const findCustomerRankByCode = async (code: string) => {
  const rank = await prisma.codes.findFirst({
    where: { 
      Code: { equals: code, mode: QUERY_CONSTANTS.insensitive },
      Status: { not: STATUS.DELETED },
      CodeTypeId: BigInt(1000002581n) 
    },
  });
  return rank ? transformCustomerRank(convertBigIntToString(rank)) : null;
};

export const createCustomerRank = async (data: CustomerRankCreateData) => {
  const created = await prisma.codes.create({
    data: {
      Id: BigInt(generateId()),
      Code: data.code,
      Description: data.description ?? undefined,
      Value: data.value ?? undefined,
      ValueType: data.valueType ?? undefined,
      Sequence: data.sequence ?? undefined,
      DisplayAs: data.displayAs ?? undefined,
      CanDelete: data.canDelete ?? true,
      CanEdit: data.canEdit ?? true,
      Status: STATUS.ACTIVE,
      CreatedBy: data.createdBy,
      CreatedOn: new Date(),
      CodeTypeId: BigInt(1000002581n),
    },
  });
  return convertBigIntToString(created);
};

export const updateCustomerRank = async (id: string, data: CustomerRankUpdateData) => {
  return await prisma.$transaction(async (tx) => {
    const existingCode = await tx.codes.findFirst({
      where: { 
        Id: BigInt(id), 
        Status: { not: 'DEL' } 
      }
    });

    if (!existingCode) {
      throw AppError.notFound("Không tìm thấy hạng khách hàng cần cập nhật!");
    }

    const oldCode = existingCode.Code;

    const updatedCode = await tx.codes.update({
      where: { Id: BigInt(id) },
      data: {
        Code: data.code,
        Description: data.description,
        Value: data.value,
        ValueType: data.valueType,
        Sequence: data.sequence,
        DisplayAs: data.displayAs,
        CanDelete: data.canDelete,
        CanEdit: data.canEdit
      }
    });

    if (data.code && data.code !== oldCode) {
      await tx.customer_point.updateMany({
        where: { Rank: oldCode },
        data: { Rank: data.code }
      });
    }

    return convertBigIntToString(updatedCode);
  });
};

export const deleteCustomerRank = async (id: string) => {
  return await prisma.$transaction(async (tx) => {
    const existingCode = await tx.codes.findFirst({
      where: { 
        Id: BigInt(id), 
        Status: { not: STATUS.DELETED } 
      }
    });

    if (!existingCode) {
      throw AppError.notFound("Không tìm thấy hạng khách hàng cần xóa!");
    }

    const { Code, DisplayAs } = existingCode;

    // Update customer points to set status to inactive
    await tx.customer_point.updateMany({
      where: { 
        OR: [
          { Rank: Code },
          { Rank: DisplayAs }
        ]
      },    
      data: { Status: STATUS.INACTIVE }
    });

    // Soft delete the code
    const deletedCode = await tx.codes.update({
      where: { Id: BigInt(id) },
      data: { Status: STATUS.DELETED }
    });

    return convertBigIntToString(deletedCode);
  });
};


export const getQuantityCustomer = async (codes: string[]) => {
  const result = await prisma.customer_point.groupBy({
    by: ["Rank"],
    where: {
      Rank: { in: codes },
    },
    _count: { _all: true },
  });

  return result.reduce((acc, row) => {
    acc[row.Rank ?? ""] = row._count._all;
    return acc;
  }, {} as Record<string, number>);
};

export const getCustomersByRank = async (params: {
  rankId: string;
  pageNum: number;
  pageSize: number;
  search?: string;
  year?: number;
  sortBy?: string;
  sortDirection?: typeof DEFAULT_PAGINATION.sortDirectionDesc | typeof DEFAULT_PAGINATION.sortDirectionAsc;
}): Promise<{
  data: any[];
  total: number;
  rankInfo: any;
}> => {
  const {
    rankId,
    pageNum = 1,
    pageSize = 10,
    search,
    year,
    sortBy = "cp.\"LastUpdated\"",
    sortDirection = DEFAULT_PAGINATION.sortDirectionDesc,
  } = params;

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  // Lấy thông tin hạng khách hàng
  const rankInfo = await prisma.codes.findFirst({
    where: { 
      Id: BigInt(rankId), 
      Status: { not: STATUS.DELETED },
      CodeTypeId: BigInt(1000002581n)
    },
    select: {
      Id: true,
      Code: true,
      Description: true,
      Value: true,
      ValueType: true,
      DisplayAs: true,
      Status: true
    }
  });

  if (!rankInfo) {
    throw AppError.notFound("Không tìm thấy hạng khách hàng");
  }

  const rankCode = rankInfo.Code;
  const rankDisplay = rankInfo.DisplayAs ?? undefined;

  const whereConditions: string[] = [
    `cp."Status" != '${STATUS.DELETED}'`
  ];

  if (rankDisplay && rankDisplay.trim()) {
    whereConditions.push(`(cp."Rank" = '${rankCode}' OR cp."Rank" = '${rankDisplay.replace(/'/g, "''")}')`);
  } else {
    whereConditions.push(`cp."Rank" = '${rankCode}'`);
  }

  if (year) {
    whereConditions.push(`cp."Year" = ${year}`);
  }

  if (search && search.trim()) {
    const searchTerm = `%${search.trim()}%`;
    whereConditions.push(`(
      LOWER(c."Name") LIKE LOWER('${searchTerm}')
    )`);
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
    SELECT COUNT(*)::int as count 
    FROM "sales"."customer_point" cp
    LEFT JOIN "sales"."customers" c ON cp."CustomerId" = c."Id"
    ${whereClause}
  `);
  const total = totalRaw?.[0]?.count || 0;

  // Lấy danh sách khách hàng theo hạng
  const customers = await prisma.$queryRawUnsafe<{
    Id: string;
    CustomerId: string;
    CustomerName: string | null;
    Year: number | null;
    TotalPoints: number | null;
    Rank: string | null;
    LastUpdated: Date | null;
    Note: string | null;
    Status: string | null;
  }[]>(`
    SELECT 
      cp."Id"::text,
      cp."CustomerId"::text,
      c."Name" as "CustomerName",
      cp."Year",
      cp."TotalPoints",
      cp."Rank",
      cp."LastUpdated",
      cp."Note",
      cp."Status"
    FROM "sales"."customer_point" cp
    LEFT JOIN "sales"."customers" c ON cp."CustomerId" = c."Id"
    ${whereClause}
    ORDER BY ${sortBy} ${sortDirection}
    LIMIT ${limit} OFFSET ${offset}
  `);

  const data = customers.map(customer => ({
    id: customer.Id,
    customerId: customer.CustomerId,
    customerName: customer.CustomerName,
    year: customer.Year,
    totalPoints: customer.TotalPoints,
    rank: customer.Rank,
    lastUpdated: customer.LastUpdated,
    note: customer.Note,
    status: customer.Status
  }));

  return {
    data,
    total,
    rankInfo: {
      id: rankInfo.Id?.toString(),
      code: rankInfo.Code,
      description: rankInfo.Description,
      value: rankInfo.Value,
      valueType: rankInfo.ValueType,
      displayAs: rankInfo.DisplayAs,
      status: rankInfo.Status
    }
  };
};

export const getCustomerGroupCounts = async () => {
  const rows = await prisma.$queryRaw<{
    CustomerGroup: string | null;
    TotalCustomer: number;
  }[]>(Prisma.sql`
    SELECT "CustomerGroup", COUNT(*)::int as "TotalCustomer"
    FROM "sales"."customers"
    WHERE "Status" != ${STATUS.DELETED}
    GROUP BY "CustomerGroup"
  `);

  return rows;
};

export const getAllCustomerGroups = async (params: GetAllCustomerGroupRequest = {
}): Promise<{
  data: CustomerGroupItem[];
  total: number;
}> => {
  const {
    pageNum = DEFAULT_PAGINATION.pageNum,
    pageSize = DEFAULT_PAGINATION.pageSize,
    search,
    sortBy = "Sequence",
    sortDirection = DEFAULT_PAGINATION.sortDirectionAsc,
  } = params || {};

  const offset = (pageNum - 1) * pageSize;
  const limit = pageSize;

  const codeType = await prisma.code_type.findFirst({
    where: {
      Name: "CustomerGroup",
      Status: { not: STATUS.DELETED },
    },
  });

  if (!codeType) {
    return { data: [], total: 0 };
  }

  const whereConditions: any = {
    CodeTypeId: codeType.Id,
    Status: { not: STATUS.DELETED },
  };

  if (search && search.trim()) {
    whereConditions.OR = [
      { Code: { contains: search.trim(), mode: QUERY_CONSTANTS.insensitive } },
      { DisplayAs: { contains: search.trim(), mode: QUERY_CONSTANTS.insensitive } },
      { Description: { contains: search.trim(), mode: QUERY_CONSTANTS.insensitive } },
    ];
  }

  const orderBy: any = {};
  switch (sortBy) {
    case "Code":
      orderBy.Code = sortDirection;
      break;
    case "DisplayAs":
      orderBy.DisplayAs = sortDirection;
      break;
    case "Description":
      orderBy.Description = sortDirection;
      break;
    case "Sequence":
    default:
      orderBy.Sequence = sortDirection;
      break;
  }

  const codes = await prisma.codes.findMany({
    where: whereConditions,
    orderBy,
    skip: offset,
    take: limit,
    select: { Id: true, Code: true, DisplayAs: true, Description: true, Sequence: true },
  });

  const total = await prisma.codes.count({
    where: whereConditions,
  });

  const countsRows = await getCustomerGroupCounts();
  const countsMap: Record<string, number> = {};
  for (const r of countsRows) {
    if (r.CustomerGroup) countsMap[r.CustomerGroup] = Number(r.TotalCustomer) || 0;
  }

  const data = codes.map((c) => ({
    id: c.Id.toString(),
    code: c.Code,
    displayAs: c.DisplayAs ?? null,
    description: c.Description ?? null,
    TotalCustomer: countsMap[String(c.Id)] ?? 0,
  }));

  return { data, total };
};

export const getCustomerGroupDetail = async (params: GetCustomerGroupDetailRequest) => {
  const { id, pageNum = DEFAULT_PAGINATION.pageNum, pageSize = DEFAULT_PAGINATION.pageSize } = params;

  const c = await prisma.codes.findUnique({
    where: { Id: BigInt(id) , Status: { not: STATUS.DELETED } },
  });

  if (!c) throw AppError.notFound("Không tìm thấy nhóm khách hàng");

  const offset = (pageNum - 1) * pageSize;

  const customers = await prisma.customers.findMany({
    where: { CustomerGroup: c.Id.toString(), Status: { not: STATUS.DELETED } },
    select: { Name: true, PhoneNumber: true, Email: true },
    orderBy: { Name: DEFAULT_PAGINATION.sortDirectionAsc },
    skip: offset,
    take: pageSize,
  });
  const total = await prisma.customers.count({
    where: { CustomerGroup: c.Id.toString(), Status: { not: STATUS.DELETED } },
  });
  return {
    displayAs: c.DisplayAs ?? null,
    customers: customers.map((c) => ({
      name: c.Name,
      phone: c.PhoneNumber,
      email: c.Email,
    })),
    total,
  };
};