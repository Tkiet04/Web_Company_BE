import { ResponseHelper } from "../utils/response";
import { extractListQueryParams } from "../utils/parser";
import { AppError } from "../utils/AppError";
import {
  ParamsRequest,
  QueryRequest,
  ListCustomersQuery,
  CreateCustomerBody,
  UpdateCustomerBody,
  AddCustomerRankRequest,
  AuthenticatedRequest,
  GetCustomerRankRequest,
  UpdateCustomerRankRequest,
  GetCustomersByRankRequest,
  AuthWithBody,
} from "../types/request";
import { customerDb } from "../db";
import { normalizePhone } from "../utils/phoneNormalization";
import { CreateCustomerRankResponse, CustomerRank, GetCustomerRankResponse, UpdateCustomerRankResponse } from "../types/response";
import { BaseResponse } from "../types/response/base";
import { DEFAULT_PAGINATION, STATUS } from "../constant";
import { GetAllCustomerGroupResponse, CreateCustomerGroupResponse, UpdateCustomerGroupResponse, DeleteCustomerGroupResponse, GetCustomerGroupDetailResponse } from "../types/response/customer";
import { GetAllCustomerGroupRequest, CreateCustomerGroupRequest, UpdateCustomerGroupRequest, GetCustomerGroupDetailRequest } from "../types/request/customer";
import * as codeDb from "../db/code.db-prisma";
import * as codeService from "./code.service";

export const listCustomers = async (req: QueryRequest<ListCustomersQuery>) => {
  const { pagination, filters } = extractListQueryParams<ListCustomersQuery>(
    req.query
  );
  const { data, total } = await customerDb.findAllCustomers({
    ...filters,
    ...pagination,
  });
  return ResponseHelper.paginated(
    data,
    { ...pagination, total },
    "Fetched customers successfully"
  );
};

export const createCustomer = async (
  req: AuthenticatedRequest<{}, CreateCustomerBody>
) => {
  const { name, phoneNumber, customerGroup } = req.body;
  if (!name || !phoneNumber || !customerGroup) {
    throw AppError.validation("Thiếu thông tin bắt buộc (*)");
  }

  const normalized = normalizePhone(phoneNumber);
  if (normalized === undefined) {
    throw AppError.validation("Số điện thoại không hợp lệ");
  }

  if (req.body.email) {
    const existingEmail = await customerDb.findByEmail(req.body.email);
    if (existingEmail) {
      throw AppError.conflict(
        `Email ${req.body.email} đã tồn tại trên hệ thống`
      );
    }
  }

  if (phoneNumber) {
    const existingPhone = await customerDb.findByPhone(phoneNumber);
    if (existingPhone) {
      throw AppError.conflict(
        `Số điện thoại ${phoneNumber} đã tồn tại trên hệ thống`
      );
    }
  }
  if (req.body.taxCode) {
    const existingTaxCode = await customerDb.findByTaxCode(req.body.taxCode);
    if (existingTaxCode) {
      throw AppError.conflict(
        `Mã số thuế ${req.body.taxCode} đã tồn tại trên hệ thống`
      );
    }
  }

  const created = await customerDb.createCustomer({
    name: req.body.name,
    phoneNumber: normalized,
    email: req.body.email,
    address: req.body.address,
    taxCode: req.body.taxCode,
    note: req.body.note,
    contactPerson: req.body.contactPerson,
    customerType: req.body.customerType,
    customerGroup: req.body.customerGroup,
    debtLimit: req.body.debtLimit,
    createdBy: req.user.name,
  });

  return ResponseHelper.success(
    created,
    "Tạo khách hàng thành công",
    "CUSTOMER_CREATED",
    201
  );
};

export const updateCustomer = async (
  req: AuthenticatedRequest<{ id: string }, UpdateCustomerBody>
) => {
  const { id } = req.params;
  const existing = await customerDb.findCustomerById(id);
  if (!existing) throw AppError.notFound("Không tìm thấy khách hàng");

  if (req.body.email && req.body.email !== existing.email) {
    const existingEmail = await customerDb.findByEmail(req.body.email);
    if (
      existingEmail &&
      existingEmail.Id?.toString() !== id &&
      existingEmail.Status !== STATUS.DELETED
    ) {
      throw AppError.conflict(
        "Email đã tồn tại trên hệ thống",
        "DUPLICATE_EMAIL"
      );
    }
  }
  if (req.body.phoneNumber && req.body.phoneNumber !== existing.phoneNumber) {
    const normalized = normalizePhone(req.body.phoneNumber);
    if (normalized === undefined)
      throw AppError.validation("Số điện thoại không hợp lệ");
    const existingPhone = await customerDb.findByPhone(normalized);
    if (
      existingPhone &&
      existingPhone.Id?.toString() !== id &&
      existingPhone.Status !== STATUS.DELETED
    ) {
      throw AppError.conflict(
        "Số điện thoại đã tồn tại trên hệ thống",
        "DUPLICATE_PHONE"
      );
    }
  }

  const updated = await customerDb.updateCustomer(id, {
    ...req.body,
    modifiedBy: req.user.name,
  });
  return ResponseHelper.success(
    updated,
    "Cập nhật khách hàng thành công",
    "CUSTOMER_UPDATED"
  );
};

export const getCustomerDetail = async (req: ParamsRequest<{ id: string }>) => {
  const { id } = req.params;
  const customer = await customerDb.findCustomerById(id);
  if (!customer) throw AppError.notFound("Không tìm thấy khách hàng");

  return ResponseHelper.success(
    customer,
    "Fetched customer detail successfully"
  );
};

export const getCustomerRank = async (
  req: QueryRequest<GetCustomerRankRequest>
): Promise<GetCustomerRankResponse> => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const search = (filters as any).search ?? (filters as any).keyword;

  const { data, total } = await customerDb.findAllCustomerRanks({
    pageNum: pagination.pageNum,
    pageSize: pagination.pageSize,
    search,
    status: filters.status,
    sortBy: filters.sortBy,
    sortDirection: (filters.sortDirection as any) ?? DEFAULT_PAGINATION.sortDirectionDesc,
  });

  const codes = data.map((item) => item.code);
  const quantityMap = await customerDb.getQuantityCustomer(codes);

  const customerRanks: CustomerRank[] = data.map((item) => ({
    Id: String(item.id),
    Code: item.code,
    Quantity: String(quantityMap[item.code] || 0),
    Description: item.description ?? undefined,
    Value: item.value ?? null,
    ValueType: item.valueType ?? null,
    Title: item.displayAs ?? "",
    CreateOn: new Date(),
    CodeTypeId: "1000002581",
  }));

  return ResponseHelper.paginated(
    customerRanks,
    { ...pagination, total },
    "Lấy các hạng khách hàng thành công"
  );
};

export const deleteCustomerRank = async (
  req: ParamsRequest<{ id: string }>
): Promise<BaseResponse<null>> => {
  const { id } = req.params;
  const existingCustomerRank = await customerDb.findCustomerRankById(id);
  if (!existingCustomerRank) {
    throw AppError.notFound("Không tìm thấy hạng khách hàng này!");
  }
  await customerDb.deleteCustomerRank(id);
  return ResponseHelper.success(null, "Đã xóa thành công!");
};

export const createCustomerRank = async (
  req: AuthWithBody<AddCustomerRankRequest>
): Promise<CreateCustomerRankResponse> => {
  const { code, description, value, valueType, sequence, displayAs, canDelete, canEdit } = req.body;
  const createdBy = req.user?.name || "system";
  
  if (!code) {
    throw AppError.validation("Thiếu thông tin bắt buộc (*)");
  }

  const existingCustomerRank = await customerDb.findCustomerRankByCode(code);
  if (existingCustomerRank) {
    throw AppError.conflict("Đã tồn tại hạng khách hàng này!");
  }

  const result = await customerDb.createCustomerRank({
    code,
    description,
    value,
    valueType,
    sequence: sequence ? Number(sequence) : undefined,
    displayAs,
    canDelete,
    canEdit,
    createdBy,
  });

  const convertedResult = {
    Id: result.Id.toString(),
    Code: result.Code,
    CodeTypeId: result.CodeTypeId.toString(),
    Value: result.Value,
    Description: result.Description,
    Status: result.Status,
    CreatedBy: result.CreatedBy,
    CanDelete: result.CanDelete,
    CanEdit: result.CanEdit,
    DisplayAs: result.DisplayAs,
    PId: result.PId ? result.PId.toString() : null,
    ValueType: result.ValueType,
    Sequence: result.Sequence,
  };

  return ResponseHelper.success(
    convertedResult,
    "Đã tạo hạng khách hàng thành công",
    "CUSTOMER_RANK_CREATED",
    201
  );
};

export const updateCustomerRank = async (
  req: AuthenticatedRequest<{ id: string }, UpdateCustomerRankRequest>
): Promise<UpdateCustomerRankResponse> => {
  const { code, description, value, valueType, sequence, displayAs, canDelete, canEdit } = req.body;
  const { id } = req.params;
  const modifiedBy = req.user?.name || "system";

  const existing = await customerDb.findCustomerRankById(id);
  if (!existing) {
    throw AppError.notFound("Không tìm thấy hạng khách hàng!");
  }
  
  if (code && code !== existing.code) {
    const duplicate = await customerDb.findCustomerRankByCode(code);
    if (duplicate) {
      throw AppError.conflict(
        `Không thể thêm thêm mã ${code}. Vui lòng chọn một mã khác!`
      );
    }
  }

  const result = await customerDb.updateCustomerRank(id, {
    code,
    description,
    value,
    valueType,
    sequence: sequence ? Number(sequence) : undefined,
    displayAs,
    canDelete,
    canEdit,
    modifiedBy,
  });
  
  const convertedResult = {
    Id: result.Id.toString(),
    Code: result.Code,
    CodeTypeId: result.CodeTypeId.toString(),
    Value: result.Value,
    Description: result.Description,
    Status: result.Status,
    CreatedBy: result.CreatedBy,
    CanDelete: result.CanDelete,
    CanEdit: result.CanEdit,
    DisplayAs: result.DisplayAs,
    PId: result.PId ? result.PId.toString() : null,
    ValueType: result.ValueType,
    Sequence: result.Sequence,
  };

  return ResponseHelper.success(
    convertedResult,
    "Cập nhật hạng khách hàng thành công",
    "CUSTOMER_RANK_UPDATED",
    200
  );
};

export const getCustomerRankDetail = async (
  req: QueryRequest<GetCustomersByRankRequest> & ParamsRequest<{ id: string }>
) => {
  const { pagination, filters } = extractListQueryParams(req.query);
  const { id } = req.params;

  const { data, total, rankInfo } = await customerDb.getCustomersByRank({
    rankId: id,
    pageNum: pagination.pageNum,
    pageSize: pagination.pageSize,
    search: filters.search,
    year: filters.year ? Number(filters.year) : undefined,
    sortBy: filters.sortBy || "cp.\"LastUpdated\"",
    sortDirection: (filters.sortDirection as any) ?? DEFAULT_PAGINATION.sortDirectionDesc,
  });

  return ResponseHelper.success(
    {
      data,
      pagination: { ...pagination, total },
      rankInfo
    },
    "Lấy chi tiết hạng khách hàng thành công",
    "CUSTOMER_RANK_DETAIL_FETCHED"
  );
};

export const getAllCustomerGroup = async (
    req: QueryRequest<GetAllCustomerGroupRequest>
  ): Promise<GetAllCustomerGroupResponse> => {
    const { pagination, filters } = extractListQueryParams(req.query);
  
    const result = await customerDb.getAllCustomerGroups({
      ...filters,
      ...pagination,
    });
  
    return ResponseHelper.paginated(
      result.data,
      { ...pagination, total: result.total },
      "Lấy danh sách nhóm khách hàng thành công"
    );
  };

export const createCustomerGroup = async (
  req: AuthenticatedRequest<{}, CreateCustomerGroupRequest>
): Promise<CreateCustomerGroupResponse> => {
    const codeType = await codeDb.findCodeTypeByName("CustomerGroup");
    if (!codeType) throw AppError.notFound("Không tìm thấy code type CustomerGroup");

    const createCustomerReq: any = {
      body: {
        Code: req.body.code,
        CodeTypeId: codeType.Id.toString(),
        Value: req.body.code,
        Description: req.body.description,
        DisplayAs: req.body.displayAs,
        Sequence: req.body.sequence,
      },
      user: req.user,
    };
    return codeService.createCode(createCustomerReq);
};

export const updateCustomerGroup = async (
  req: AuthenticatedRequest<{ id: string }, UpdateCustomerGroupRequest>
): Promise<UpdateCustomerGroupResponse> => {
  const updateCustomerGroupReq: any = {
    params: { id: req.params.id },
    body: {
      Code: req.body.code,
      DisplayAs: req.body.displayAs,
      Description: req.body.description,
      Sequence: req.body.sequence,
    },
    user: req.user,
  };
  return codeService.updateCode(updateCustomerGroupReq);
};

export const deleteCustomerGroup = async (
  req: AuthenticatedRequest<{ id: string }, {}>
): Promise<DeleteCustomerGroupResponse> => {
  const adaptedReq: any = { params: { id: req.params.id } };
  return codeService.deleteCode(adaptedReq);
};

export const getCustomerGroupDetail = async (
  req: ParamsRequest<{ id: string }>
): Promise<GetCustomerGroupDetailResponse> => {
  const { id } = req.params;
  const { pagination } = extractListQueryParams<GetCustomerGroupDetailRequest>(req.query);
  const customerGroupDetail = await customerDb.getCustomerGroupDetail({ id, ...pagination });
  if (!customerGroupDetail) throw AppError.notFound("Không tìm thấy nhóm khách hàng");
  const { customers, total, displayAs } = customerGroupDetail;
  return {
    ...ResponseHelper.paginated(customers, {
      ...pagination,
      total,
    }, "Lấy chi tiết nhóm khách hàng thành công"),
    displayAs,
  };
};