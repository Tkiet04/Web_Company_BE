
import { AuthWithBody, QueryRequest } from "../types/request/base";
import { extractListQueryParams } from "../utils/parser";
import { ResponseHelper } from "../utils/response";
import { CreateEmployeePositionRequest, GetAllEmployeesWithPositionsRequest } from "../types/request/employeePosition";
import { CreateEmployeePositionResponse, GetAllEmployeesWithPositionsResponse } from "../types/response/employeePosition";
import { employeePositionDb } from "../db";
import { AppError } from "../utils/AppError";
import { generateId } from "../utils/id.generator";
import { transformEmployeePosition } from "../utils/transformData";
import { createEmployeePositionRecord, findExistingEmployeePosition } from "../db/employeePosition.db-prisma";

export const getAllEmployeesWithPositions = async (
  req: QueryRequest<GetAllEmployeesWithPositionsRequest>
): Promise<GetAllEmployeesWithPositionsResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);

  const result = await employeePositionDb.findAllEmployeesWithPositions({
    ...filters,
    ...pagination,
  });

  return ResponseHelper.paginated(
    result.data,
    { ...pagination, total: result.total },
    "Employees with positions retrieved successfully"
  );
};

export const createEmployeePosition = async (
  req: AuthWithBody<CreateEmployeePositionRequest>
): Promise<CreateEmployeePositionResponse> => {
  const createdBy = req.user.name;
  const id = generateId();

  if (req.body.endDate && req.body.startDate > req.body.endDate){
    throw new AppError("Ngày kết thúc không được sớm hơn ngày bắt đầu", 409);
  }

  const existing = await findExistingEmployeePosition(req.body);
  if (existing) {
    throw new AppError("Nhân viên đã có vị trí này ở phòng ban này", 409);
  }

  const employeePosition = await createEmployeePositionRecord(req.body, createdBy, id);

  const transformed = transformEmployeePosition(employeePosition);

  return ResponseHelper.success(
    transformed,
    "Tạo vị trí nhân viên thành công",
    "EMPLOYEE_POSITION_CREATED",
    201
  );
};
