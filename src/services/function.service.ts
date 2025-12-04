import { functionDb } from "../db";
import { AppError } from "../utils/AppError";
import { generateId } from "../utils/id.generator";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";
import {
  CreateFunctionRequest,
  GetAllFunctionsRequest,
  UpdateFunctionRequest,
} from "../types/request/function";
import {
  CreateFunctionResponse,
  GetAllFunctionsResponse,
  GetFunctionByIdResponse,
  UpdateFunctionResponse,
} from "../types/response/function";
import {
  AuthenticatedRequest,
  AuthWithBody,
  ParamsRequest,
  QueryRequest,
} from "../types/request/base";

export const getAllFunctions = async (
  req: QueryRequest<GetAllFunctionsRequest>
): Promise<GetAllFunctionsResponse> => {
  const { pagination, filters } =
    extractListQueryParams<GetAllFunctionsRequest>(req.query);
  const { data, total } = await functionDb.findAllFunctions({
    ...filters,
    ...pagination,
  });

  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Đã lấy tất cả chức năng thành công"
  );
};

export const getFunctionById = async (
  req: ParamsRequest<{ id: string }>
): Promise<GetFunctionByIdResponse> => {
  const { id } = req.params;

  const result = await functionDb.findFunctionById(id);
  if (!result) {
    throw AppError.notFound("Không tìm thấy chức năng");
  }

  return ResponseHelper.success(
    result,
    "Đã lấy chức năng thành công",
    "FUNCTION_FOUND",
    200
  );
};

export const createFunction = async (
  req: AuthWithBody<CreateFunctionRequest>
): Promise<CreateFunctionResponse> => {
  const { name, code } = req.body;

  const existing = await functionDb.findFunctionByCode(code);
  if (existing) {
    throw AppError.conflict(`Đã tồn tại chức năng với mã ${code}`);
  }

  const existingName = await functionDb.findFunctionByName(name);
  if (existingName) {
    throw AppError.conflict(`Đã tồn tại chức năng với tên ${name}`);
  }

  const id = generateId();
  const result = await functionDb.create({
    id,
    ...req.body,
    createdBy: req.user.name,
  });

  return ResponseHelper.success(
    result,
    "Đã tạo chức năng thành công",
    "FUNCTION_CREATED",
    201
  );
};

export const updateFunction = async (
  req: AuthenticatedRequest<{ id: string }, UpdateFunctionRequest>
): Promise<UpdateFunctionResponse> => {
  const { id } = req.params;
  const { level, pid } = req.body;

  const existing = await functionDb.findFunctionById(id);
  if (!existing) {
    throw AppError.notFound(`Không tìm thấy chức năng`);
  }

  if (level === 1) {
    if (pid !== null && pid !== undefined) {
      throw AppError.validation(
        "Chức năng ở level 1 không được có chức năng cha"
      );
    }
  } else if (level > 1) {
    if (!pid || isNaN(Number(pid))) {
      throw AppError.validation(
        "Chức năng cha là bắt buộc và là số nguyên dương > 1"
      );
    }
    const parentFunction = await functionDb.findFunctionById(pid);
    if (!parentFunction) {
      throw AppError.notFound("Không tìm thấy chức năng cha");
    }

    if (parentFunction.level !== level - 1) {
      throw AppError.validation(`Chức năng cha phải có level là ${level - 1}`);
    }
  }

  const result = await functionDb.update(id, {
    ...req.body,
    modifiedBy: req.user.name,
  });

  return ResponseHelper.success(
    result,
    "Cập nhật chức năng thành công",
    "FUNCTION_UPDATED",
    200
  );
};
