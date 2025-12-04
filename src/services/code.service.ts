import * as codeDb from "../db/code.db-prisma";
import { AppError } from "../utils/AppError";
import { generateId } from "../utils/id.generator";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";
import {
  CreateCodeRequest,
  GetAllCodesRequest,
  GetCodesByTypeRequest,
  UpdateCodeRequest,
} from "../types/request/code";
import {
  CreateCodeResponse,
  DeleteCodeResponse,
  GetAllCodesResponse,
  GetCodeByIdResponse,
  GetCodesByTypeResponse,
  UpdateCodeResponse,
} from "../types/response/code";
import {
  AuthenticatedRequest,
  AuthWithBody,
  AuthWithParams,
  QueryRequest,
} from "../types/request/base";
import { STATUS } from "../constant";
import { normalizeStatus } from "../utils/status";

export const getCodesByType = async (
  req: QueryRequest<GetCodesByTypeRequest>
): Promise<GetCodesByTypeResponse> => {
  const { type } = req.query;

  if (!type) {
    throw AppError.validation("Tham số 'type' là bắt buộc");
  }

  const codeType = await codeDb.findCodeTypeByName(type);

  if (!codeType) {
    throw AppError.notFound("Không tìm thấy code");
  }

  const result = await codeDb.findCodesByTypeId(codeType.Id);
  const convertedResult = result.map((item) => ({
    ...item,
    Id: item.Id.toString(),
    CodeTypeId: item.CodeTypeId.toString(),
    PId: item.PId ? item.PId.toString() : null,
  }));

  return ResponseHelper.success(
    convertedResult,
    "Lấy danh sách code thành công",
    "CODES_FOUND",
    200
  );
};

export const getAllCodes = async (
  req: QueryRequest<GetAllCodesRequest>
): Promise<GetAllCodesResponse> => {
  const { pagination, filters } = extractListQueryParams<GetAllCodesRequest>(
    req.query
  );

  const dbParams = {
    ...filters,
    ...pagination,
    keyword: filters.search,
    status: normalizeStatus(filters.status),
  };

  const { data, total } = await codeDb.findAllCodes(dbParams);

  const convertedData = data.map((item) => ({
    ...item,
    Id: item.Id.toString(),
    CodeTypeId: item.CodeTypeId.toString(),
    PId: item.PId ? item.PId.toString() : null,
  }));

  return ResponseHelper.paginated(
    convertedData,
    { ...pagination, total },
    "Đã lấy tất cả codes thành công"
  );
};

export const getCodeById = async (
  req: AuthWithParams<{ id: string }>
): Promise<GetCodeByIdResponse> => {
  const { id } = req.params;

  const result = await codeDb.findCodeById(id);
  if (!result) {
    throw AppError.notFound("Không tìm thấy code");
  }

  const convertedResult = {
    ...result,
    Id: result.Id.toString(),
    CodeTypeId: result.CodeTypeId.toString(),
    PId: result.PId ? result.PId.toString() : null,
  };

  return ResponseHelper.success(
    convertedResult,
    "Đã lấy code thành công",
    "CODE_FOUND",
    200
  );
};

export const existingParent = async (PId: string, codeTypeId: string) => {
  const existingCodeType = await codeDb.findCodeById(PId);
  if (!existingCodeType) {
    throw AppError.notFound("Không tìm thấy Code từ PId");
  }
  if (existingCodeType.CodeTypeId !== BigInt(codeTypeId)) {
    throw AppError.notFound(
      "Không thể thêm bản ghi này! vui lòng nhập lại PId"
    );
  }
};

export const createCode = async (
  req: AuthWithBody<CreateCodeRequest>
): Promise<CreateCodeResponse> => {
  const codeRequest = req.body;

  const codeType = await codeDb.findCodeTypeById(codeRequest.CodeTypeId);
  if (!codeType) {
    throw AppError.notFound("Không tìm thấy code type");
  }
  if (codeRequest.PId) {
    await existingParent(codeRequest.PId, codeRequest.CodeTypeId);
  }

  const existingCode = await codeDb.findCodeByCode(
    codeRequest.Code,
    codeRequest.CodeTypeId
  );
  if (existingCode && existingCode.Status !== STATUS.DELETED) {
    throw AppError.conflict(
      `Đã tồn tại mã "${codeRequest.Code}"`
    );
  }

//   const existingValue = await codeDb.findCodeByValue(
//     codeRequest.Value,
//     codeRequest.CodeTypeId
//   );
//   if (existingValue && existingValue.Status !== STATUS.DELETED) {
//     throw AppError.conflict(
//       `Đã tồn tại tên "${codeRequest.Value}"`
//     );
//   }

  if (existingCode && existingCode.Status === STATUS.DELETED) {
    const updated = await codeDb.updateCode(existingCode.Id.toString(), {
      ...codeRequest,
      Status: STATUS.ACTIVE,
      CreatedBy: req.user.name,
      CreatedOn: new Date(),        
    });

    const result = {
      Id: updated.Id.toString(),
      Code: updated.Code,
      CodeTypeId: updated.CodeTypeId.toString(),
      Value: updated.Value,
      Description: updated.Description,
      Status: updated.Status,
      CreatedBy: updated.CreatedBy,
      CanDelete: updated.CanDelete,
      CanEdit: updated.CanEdit,
      DisplayAs: updated.DisplayAs,
      PId: updated.PId ? updated.PId.toString() : undefined,
      ValueType: updated.ValueType,
      Sequence: updated.Sequence,
    };
    return ResponseHelper.success(
      result,
      "Đã tạo code thành công",
      "CODE_CREATED",
      201
    );
  }
  const id = generateId();
  codeRequest.Sequence =
    (await codeDb.maxSequenceRecord(BigInt(codeRequest.CodeTypeId))) + 1;
  const result = await codeDb.createCode({
    Id: id,
    ...codeRequest,
    CreatedBy: req.user.name,
  });

  const convertedResult = {
    ...result,
    Id: result.Id.toString(),
    CodeTypeId: result.CodeTypeId.toString(),
    PId: result.PId ? result.PId.toString() : null,
  };

  return ResponseHelper.success(
    convertedResult,
    "Đã tạo code thành công",
    "CODE_CREATED",
    201
  );
};

export const updateCode = async (
  req: AuthenticatedRequest<{ id: string }, UpdateCodeRequest>
): Promise<UpdateCodeResponse> => {
  const { id } = req.params;

  const existing = await codeDb.findCodeById(id);
  if (!existing) {
    throw AppError.notFound("Không tìm thấy code");
  }

  if (existing.CanEdit === false) {
    throw AppError.forbidden("Code này không thể chỉnh sửa");
  }

  if (req.body.Code && req.body.Code !== existing.Code) {
    const duplicate = await codeDb.findCodeByCode(
      req.body.Code,
      existing.CodeTypeId.toString()
    );
    if (duplicate) {
      throw AppError.conflict(
        `Đã tồn tại mã ${req.body.Code} này`
      );
    }
  }

  if (req.body.PId) {
    await existingParent(req.body.PId, existing.CodeTypeId.toString());
  }
  
  const result = await codeDb.updateCode(id, {
    ...req.body,
    Sequence: req.body.Sequence ?? existing.Sequence ?? undefined,
    CreatedBy: req.user.name,
    CreatedOn: new Date(),
  });

  const convertedResult = {
    ...result,
    Id: result.Id.toString(),
    CodeTypeId: result.CodeTypeId.toString(),
    PId: result.PId ? result.PId.toString() : null,
  };

  return ResponseHelper.success(
    convertedResult,
    "Cập nhật code thành công",
    "CODE_UPDATED",
    200
  );
};

export const deleteCode = async (
  req: AuthWithParams<{ id: string }>
): Promise<DeleteCodeResponse> => {
  const { id } = req.params;

  const existing = await codeDb.findCodeById(id);
  if (!existing) {
    throw AppError.notFound("Không tìm thấy code để xóa");
  }

  if (existing.CanDelete === false) {
    throw AppError.forbidden("Code này không thể xóa");
  }

  const result = await codeDb.deleteCode(id);
  if (!result) {
    throw AppError.notFound("Không tìm thấy code để xóa");
  }

  return ResponseHelper.success(
    null,
    "Đã xóa code thành công",
    "CODE_DELETED",
    200
  );
};
