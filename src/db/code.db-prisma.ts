import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { DEFAULT_PAGINATION, QUERY_CONSTANTS, STATUS } from "../constant";

export const findCodeTypeByName = async (name: string) => {
  return await prisma.code_type.findFirst({
    where: {
      Name: name,
      Status: { not: STATUS.DELETED },
    },
  });
};

export const findCodesByTypeId = async (typeId: bigint) => {
  return await prisma.codes.findMany({
    where: {
      CodeTypeId: typeId,
      Status: { not: STATUS.DELETED },
    },
    orderBy: {
      Sequence: DEFAULT_PAGINATION.sortDirectionAsc, 
    },
  });
};

export const findAllCodes = async (params: {
  pageNum?: number;
  pageSize?: number;
  keyword?: string;
  codeTypeId?: string;
  status?: string[];
  sortBy?: string;
  sortOrder?: typeof DEFAULT_PAGINATION.sortDirectionAsc | typeof DEFAULT_PAGINATION.sortDirectionDesc;
}) => {
  const {
    pageNum = 1,
    pageSize = 10,
    keyword,
    codeTypeId,
    status,
    sortBy = DEFAULT_PAGINATION.sortBy,
    sortOrder = DEFAULT_PAGINATION.sortDirectionDesc,
  } = params;

  const where: Prisma.codesWhereInput = {
    Status: { not: STATUS.DELETED },
  };

  if (keyword) {
    where.OR = [
      { Code: { contains: keyword, mode: QUERY_CONSTANTS.insensitive } },
      { Value: { contains: keyword, mode: QUERY_CONSTANTS.insensitive } },
      { Description: { contains: keyword, mode: QUERY_CONSTANTS.insensitive } },
      { DisplayAs: { contains: keyword, mode: QUERY_CONSTANTS.insensitive } },
    ];
  }

  if (codeTypeId) {
    where.CodeTypeId = BigInt(codeTypeId);
  }

  if (status && status.length > 0) {
    const filteredStatus = status.filter((s) => s !== STATUS.DELETED);
    if (filteredStatus.length > 0) {
      where.Status = { in: filteredStatus };
    }
  }

  const orderBy: Prisma.codesOrderByWithRelationInput = {};
  switch (sortBy) {
    case "Code":
      orderBy.Code = sortOrder;
      break;
    case "Value":
      orderBy.Value = sortOrder;
      break;
    case "Status":
      orderBy.Status = sortOrder;
      break;
    case "CreatedOn":
      orderBy.CreatedOn = sortOrder;
      break;
    default:
      orderBy.CreatedOn = sortOrder;
      break;
  }

  const skip = (pageNum - 1) * pageSize;

  const [data, total] = await Promise.all([
    prisma.codes.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
    }),
    prisma.codes.count({ where }),
  ]);

  return { data, total };
};

export const findCodeById = async (id: string) => {
  return await prisma.codes.findFirst({
    where: {
      Id: BigInt(id),
      Status: { not: STATUS.DELETED },
    },
  });
};

export const findCodeByCode = async (code: string, codeTypeId: string) => {
  return await prisma.codes.findFirst({
    where: {
      Code: {
        equals: code,
        mode: QUERY_CONSTANTS.insensitive,
      },
      CodeTypeId: BigInt(codeTypeId),
      //   Status: { not: STATUS.DELETED }
    },
  });
};

export const findCodeByValue = async (value: string, codeTypeId: string) => {
    return await prisma.codes.findFirst({
      where: {
        Value: {
          equals: value,
          mode: QUERY_CONSTANTS.insensitive,
        },
        CodeTypeId: BigInt(codeTypeId),
        Status: { not: STATUS.DELETED }
      },
    });
  };

export const maxSequenceRecord = async (
  codeTypeId: bigint
): Promise<number> => {
  const maxSequenceRecord = await prisma.codes.findFirst({
    where: {
      CodeTypeId: codeTypeId,
      Status: STATUS.ACTIVE,
    },
    orderBy: {
      Sequence: DEFAULT_PAGINATION.sortDirectionDesc,
    },
    select: {
      Sequence: true,
    },
  });
  return maxSequenceRecord?.Sequence!;
};

export const createCode = async (data: {
  Id: string;
  Code: string;
  CodeTypeId: string;
  Value?: string;
  Description?: string;
  Status?: string;
  CreatedBy: string;
  CanDelete?: boolean;
  CanEdit?: boolean;
  DisplayAs?: string;
  PId?: string;
  ValueType?: string;
  Sequence?: number;
}) => {
  return await prisma.codes.create({
    data: {
      Id: BigInt(data.Id),
      Code: data.Code,
      CodeTypeId: BigInt(data.CodeTypeId),
      Value: data.Value,
      Description: data.Description,
      Status: data.Status || STATUS.ACTIVE,
      CreatedBy: data.CreatedBy,
      CreatedOn: new Date(),
      CanDelete: data.CanDelete ?? true,
      CanEdit: data.CanEdit ?? true,
      DisplayAs: data.DisplayAs,
      PId: data.PId ? BigInt(data.PId) : null,
      ValueType: data.ValueType,
      Sequence: data.Sequence,
    },
  });
};

export const updateCode = async (
  id: string,
  data: {
    Code?: string;
    Value?: string;
    Description?: string;
    Status?: string;
    CreatedOn?: Date;
    CreatedBy?: string;
    CanDelete?: boolean;
    CanEdit?: boolean;
    DisplayAs?: string;
    PId?: string;
    ValueType?: string;
    Sequence?: number;
  }
) => {
  const updateData: any = { ...data };

  if (data.PId !== undefined) {
    updateData.PId = data.PId ? BigInt(data.PId) : null;
  }

  return await prisma.codes.update({
    where: { Id: BigInt(id) },
    data: updateData,
  });
};

export const deleteCode = async (id: string) => {
  const existing = await prisma.codes.findUnique({
    where: { Id: BigInt(id) },
  });

  if (!existing || existing.Status === STATUS.DELETED) {
    return null;
  }

  return await prisma.codes.update({
    where: { Id: BigInt(id) },
    data: { Status: STATUS.DELETED },
  });
};

export const findCodeTypeById = async (id: string) => {
  return await prisma.code_type.findFirst({
    where: {
      Id: BigInt(id),
      Status: { not: STATUS.DELETED },
    },
  });
};
