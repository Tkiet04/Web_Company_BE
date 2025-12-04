import prisma from "../config/prisma.config";
import { STATUS } from "../constant";
import { BaseListRequest, ParamsRequest } from "../types/request";
import { Code } from "../types/response/code";

export const getQuantitySupplier = async (codes: string[]) => {
  const result = await prisma.suppliers.groupBy({
    by: ["SupplierGroup"],
    where: {
      SupplierGroup: { in: codes },
    },
    _count: { _all: true },
  });

  return result.reduce((acc, row) => {
    acc[row.SupplierGroup ?? ""] = row._count._all;
    return acc;
  }, {} as Record<string, number>);
};

export const updateSupplierGroup = async (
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
    ValueType?: string;
    Sequence?: number;
  }
) => {
  return await prisma.$transaction(async (tx) => {
    const oldData = await tx.$queryRaw<{ Code: string }[]>`
      SELECT "Code" FROM "identity"."codes" 
      WHERE "Id" = ${BigInt(id)} AND "Status" != 'DEL'
    `;

    if (oldData.length === 0) {
      throw new Error("Code not found");
    }

    const oldCode = oldData[0].Code;

    await tx.$executeRaw`
      UPDATE "identity"."codes"
      SET
        "Code" = COALESCE(${data.Code}, "Code"),
        "Description" = COALESCE(${data.Description}, "Description"),
        "CanDelete" = COALESCE(${data.CanDelete}, "CanDelete"),
        "CanEdit" = COALESCE(${data.CanEdit}, "CanEdit"),
        "DisplayAs" = COALESCE(${data.DisplayAs}, "DisplayAs")
      WHERE "Id" = ${BigInt(id)} AND "Status" != 'DEL'
    `;
    if (data.Code && data.Code !== oldCode) {
      await tx.$executeRaw`
        UPDATE "inventories"."suppliers"
        SET "SupplierGroup" = ${data.Code}
        WHERE "SupplierGroup" = ${oldCode}
      `;
    }

    const updated = await tx.$queryRaw<Code[]>`
      SELECT * FROM "identity"."codes" WHERE "Id" = ${BigInt(id)}
    `;

    return updated[0];
  });
};


export const deleteSupplierGroup = async (id: string) => {
  return await prisma.$transaction(async (tx) => {
    const codeToDelete = await tx.$queryRaw<{ Code: string; DisplayAs: string }[]>`
      SELECT "Code", "DisplayAs" FROM "identity"."codes" 
      WHERE "Id" = ${BigInt(id)} AND "Status" != 'DEL'
    `;

    if (codeToDelete.length === 0) {
      throw new Error("Không tìm thấy nhóm nhà cung cấp cần xóa!");
    }

    const { Code, DisplayAs } = codeToDelete[0];

    await tx.$executeRaw`
      UPDATE "inventories"."suppliers"
      SET "Status" = 'INA'
      WHERE "SupplierGroup" = ${Code} OR "SupplierGroup" = ${DisplayAs}
    `;

    const deletedCode = await tx.$queryRaw<Code[]>`
      UPDATE "identity"."codes"
      SET "Status" = 'DEL'
      WHERE "Id" = ${BigInt(id)}
      RETURNING *
    `;

    return deletedCode[0];
  });
};
