import { positionDb, salaryDb } from "../db";
import {
  AuthenticatedRequest,
  BaseListRequest,
  BodyRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import {
  AddPositionResponse,
  BasePosition,
  GetPositionsResponse,
  Position,
  UpdatePositionResponse,
} from "../types/response/position";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";
import { AppError } from "../utils/AppError";
import { PositionRequest } from "../types/request/position";
import { STATUS } from "../constant";
import { generateId } from "../utils/id.generator";
import { BaseResponse } from "../types/response/base";
import { getAllBasePosition } from "../db/position.db-prisma";

export const getPositions = async (
  req: QueryRequest<BaseListRequest>
): Promise<GetPositionsResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { data, total } = await positionDb.findAllPosition({
    ...filters,
    ...pagination,
  });

  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Lấy các chức danh thành công"
  );
};

export const getPosition = async (
  req: ParamsRequest<{ id: string }>
): Promise<BaseResponse<Position>> => {
  const { id } = req.params;
  const position = await positionDb.findById(id);
  if (!position) {
    throw AppError.notFound("Không tìm thấy chức danh");
  }

  const existingSalary = await salaryDb.findById(position.SalaryStructureId);
  if (existingSalary) {
    position.SalaryStructureId = existingSalary.Code!;
  }

  return ResponseHelper.success(position, "Lấy chức danh thành công");
};

export const addPosition = async (
  req: BodyRequest<PositionRequest>
): Promise<AddPositionResponse> => {
  const data = req.body;
  const createBy = req.user?.name;
  if (!createBy)
    throw AppError.unauthorized("Không xác định được người gửi yêu cầu");
  const existingSalary = await salaryDb.findByCode(data.SalaryStructureId);
  if (!existingSalary) {
    throw AppError.notFound("Không tìm thấy bảng lương tương ứng");
  }
  data.SalaryStructureId = existingSalary.Id.toString();

  const existingPosition = await positionDb.findByCode(data.Code);
  if (existingPosition) {
    if (existingPosition.Status === STATUS.DELETED) {
      const restored = await positionDb.updatePosition(
        existingPosition.Id,
        data,
        createBy,
        true
      );
      return ResponseHelper.success(restored, "Thêm chức danh thành công!");
    }
    throw AppError.conflict("Đã tồn tại mã chức danh này trong hệ thống!");
  }

  const id = generateId();
  const added = await positionDb.addPosition(BigInt(id), data, createBy);
  return ResponseHelper.success(added, "Thêm chức danh mới thành công");
};

export const updatePosition = async (
  req: AuthenticatedRequest<{ id: string }, PositionRequest>
): Promise<UpdatePositionResponse> => {
  const data = req.body;
  const { id } = req.params;
  const createBy = req.user?.name;
  if (!createBy)
    throw AppError.unauthorized("Không xác định được người gửi yêu cầu");

  const existingSalary = await salaryDb.findByCode(data.SalaryStructureId);
  if (!existingSalary) {
    throw AppError.notFound("Không tìm thấy bảng lương tương ứng");
  }
  data.SalaryStructureId = existingSalary.Id.toString();

  const existingPosition = await positionDb.findById(id);
  if (!existingPosition) {
    throw AppError.notFound("Không tìm thấy chức danh này!");
  }
  const existingPositionByCode = await positionDb.findByCode(data.Code);
  if (existingPositionByCode && existingPositionByCode.Id.toString() !== id) {
    throw AppError.conflict("Không thể sử dụng mã chức danh này!");
  }

  const added = await positionDb.updatePosition(
    BigInt(id),
    data,
    createBy,
    false
  );
  return ResponseHelper.success(added, "Thêm chức danh mới thành công");
};

// const existingPosition = async (
//   id: string,
//   code: string
// ): Promise<boolean> => {
//     const condition = "NOT id";
//     const position = await positionDb
// };
export const deletePosition = async (
  req: ParamsRequest<{ id: string }>
): Promise<BaseResponse<Position>> => {
  const { id } = req.params;
  const userName = req.user?.name;
  if (!userName)
    throw AppError.unauthorized("Không xác định được người gửi yêu cầu");
  const existingPosition = await positionDb.findById(id);
  if (!existingPosition) {
    throw AppError.notFound("Không tìm thấy chức danh cần xóa!");
  }
  const deleted = await positionDb.deletePosition(id, userName);
  return ResponseHelper.success(deleted, "Xóa thành công!");
};

export const getAllBasePositions = async (): Promise<BaseResponse<Array<{ id: string; title: string }>>> => {
    const positions = await getAllBasePosition();
  
    return ResponseHelper.success(positions, "Positions retrieved successfully");  };
