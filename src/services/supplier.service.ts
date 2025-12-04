import { STATUS } from "../constant";
import { codeDb, supplierDb } from "../db";
import {
  AuthenticatedRequest,
  BodyRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import {
  AddSupplierGroupRequest,
  GetSupplierGroupRes,
  UpdateSupplierGroupRequest,
} from "../types/request/supplier";
import { BaseResponse } from "../types/response/base";
import {
  CreateSupplierGroupResponse,
  GetSupplierGroupResponse,
  SupplierGroup,
  UpdateSuppplierGroupResponse,
} from "../types/response/supplier";
import { AppError } from "../utils/AppError";
import { generateId } from "../utils/id.generator";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";

export const getSupplierGroup = async (
  req: QueryRequest<GetSupplierGroupRes>
): Promise<GetSupplierGroupResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const codeType = await codeDb.findCodeTypeByName("SupplierGroup");

  if (!codeType) {
    throw AppError.notFound("Không tìm thấy các nhóm nhà cung cấp!");
  }

  const { data, total } = await codeDb.findAllCodes({
    ...filters,
    ...pagination,
    codeTypeId: codeType.Id.toString(),
  });
  const codes = data.map((item) => item.Code);

  const quantityMap = await supplierDb.getQuantitySupplier(codes);

  const supplierGroups: SupplierGroup[] = data.map((item) => ({
    Id: String(item.Id),
    Code: item.Code,
    Quantity: String(quantityMap[item.Code] || 0),
    Description: item.Description ?? undefined,
    Title: item.DisplayAs ?? "",
    CreateOn: item.CreatedOn ? item.CreatedOn.toISOString() : "",
    CodeTypeId: item.CodeTypeId.toString(),
  }));

  return ResponseHelper.paginated(
    supplierGroups,
    { ...pagination, total },
    "Lấy các nhóm nhà sản xuất thành công thành công"
  );
};

export const deleteSupplierGroup = async (
  req: ParamsRequest<{ id: string }>
): Promise<BaseResponse<null>> => {
  const { id } = req.params;
  const existingSupplierGroup = await codeDb.findCodeById(id);
  if (!existingSupplierGroup) {
    throw AppError.notFound("Không tìm thấy nhóm nhà cung cấp này!");
  }
  await supplierDb.deleteSupplierGroup(id);
  return ResponseHelper.success(null, "Đã xóa thành công!");
};

export const addSupplierGroup = async (
  req: BodyRequest<AddSupplierGroupRequest>
): Promise<CreateSupplierGroupResponse> => {
  const data = req.body;
  const createdBy = req.user?.name;
  const codeType = await codeDb.findCodeTypeById(data.CodeTypeId);
  if (!codeType) {
    throw AppError.notFound("Không tìm thấy code type");
  }
  const existingSupplierGroup = await codeDb.findCodeByCode(
    data.Code,
    data.CodeTypeId
  );
  if (existingSupplierGroup) {
    if (existingSupplierGroup.Status === STATUS.DELETED) {
      const retored = await codeDb.updateCode(
        existingSupplierGroup.Id.toString(),
        {
          ...data,
          Status: STATUS.ACTIVE,
          CreatedBy: createdBy,
          CreatedOn: new Date(),
          CanDelete: true,
          CanEdit: true,
        }
      );

      const result = {
        Id: retored.Id.toString(),
        Code: retored.Code,
        CodeTypeId: retored.CodeTypeId.toString(),
        Value: retored.Value,
        Description: retored.Description,
        Status: retored.Status,
        CreatedBy: retored.CreatedBy,
        CanDelete: retored.CanDelete,
        CanEdit: retored.CanEdit,
        DisplayAs: retored.DisplayAs,
        PId: retored.PId ? retored.PId.toString() : undefined,
        ValueType: retored.ValueType,
        Sequence: retored.Sequence,
      };
      return ResponseHelper.success(
        result,
        "Đã tạo nhóm nhà cung cấp thành công",
        "SUPPLIER_GROUP_CREATED",
        201
      );
    }
    throw AppError.conflict("Đã tồn tại nhóm nhà cung cấp này!");
  }

  const id = generateId();
  const result = await codeDb.createCode({
    Id: id,
    ...data,
    CreatedBy: createdBy!,
    CanDelete: true,
    CanEdit: true,
  });

  const convertedResult = {
    ...result,
    Id: result.Id.toString(),
    CodeTypeId: result.CodeTypeId.toString(),
    PId: result.PId ? result.PId.toString() : null,
  };

  return ResponseHelper.success(
    convertedResult,
    "Đã tạo nhóm nhà cung cấp thành công",
    "SUPPLIER_GROUP_CREATED",
    201
  );
};

export const updateSupplierGroup = async (
  req: AuthenticatedRequest<{ id: string }, UpdateSupplierGroupRequest>
): Promise<UpdateSuppplierGroupResponse> => {
  const data = req.body;
  const { id } = req.params;

  const existing = await codeDb.findCodeById(id);
  if (!existing) {
    throw AppError.notFound("Không tìm thấy nhóm nhà cung cấp!");
  }
  
  if (data.Code && data.Code !== existing.Code) {
    const duplicate = await codeDb.findCodeByCode(
      data.Code,
      existing.CodeTypeId.toString()
    );

    if (duplicate) {
      throw AppError.conflict(
        `Không thể thêm thêm mã ${data.Code}. Vui lòng chọn một mã khác!`
      );
    }
  }

  const result = await supplierDb.updateSupplierGroup(id, {
    ...data,
  });
  const convertedResult = {
    ...result,
    Id: result.Id.toString(),
    CodeTypeId: result.CodeTypeId.toString(),
    PId: result.PId ? result.PId.toString() : null,
  };

  return ResponseHelper.success(
    convertedResult,
    "Cập nhật nhóm nhà cung cấp thành công",
    "SUPPLIER_GROUP_CREATED",
    200
  );
};
