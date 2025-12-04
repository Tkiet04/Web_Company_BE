export const EMPLOYEE_VALID_COLUMNS = [
  'id', 'userId', 'userName', 'employeeCode', 'firstName', 'lastName', 'fullName',
  'dateOfBirth', 'gender', 'nationalId', 'address', 'phone', 'email', 
  'maritalStatus', 'status', 'createdOn', 'createdBy', 'modifiedOn', 'modifiedBy'
] as const;

export type EmployeeValidColumn = typeof EMPLOYEE_VALID_COLUMNS[number];

export const EMPLOYEE_VALID_STATUSES = ['ACT', 'INA', 'DEL', 'EXP', 'SUS'] as const;
export type EmployeeStatus = typeof EMPLOYEE_VALID_STATUSES[number];

export const EMPLOYEE_VALID_SEARCH_FIELDS = ['employeeCode', 'firstName', 'lastName', 'fullName', 'email', 'phone', 'userName'] as const;
export type EmployeeValidSearchField = typeof EMPLOYEE_VALID_SEARCH_FIELDS[number];

export const EMPLOYEE_VALID_SORT_DIRECTIONS = ['asc', 'desc'] as const;

export const EMPLOYEE_MAX_EXCEL_EXPORT_PAGE_SIZE = 10000;
export const EMPLOYEE_MIN_EXCEL_EXPORT_PAGE_SIZE = 0;

export const EMPLOYEE_IMPORT_CONFIG = {
  BATCH_SIZE: 100,
  DELAY_BETWEEN_BATCHES: 50,
} as const;

// Employee-specific column mappings
export const EMPLOYEE_COLUMN_HEADER_VI: Record<string, string> = {
  id: "Mã nhân viên",
  userId: "Mã người dùng",
  userName: "Tên đăng nhập",
  employeeCode: "Mã số nhân viên",
  firstName: "Tên",
  lastName: "Họ",
  fullName: "Họ và tên",
  dateOfBirth: "Ngày sinh",
  gender: "Giới tính",
  nationalId: "CMND/CCCD",
  address: "Địa chỉ",
  phone: "Số điện thoại",
  email: "Email",
  maritalStatus: "Tình trạng hôn nhân",
  status: "Trạng thái",
  createdOn: "Ngày tạo",
  createdBy: "Người tạo",
  modifiedOn: "Ngày sửa",
  modifiedBy: "Người sửa"
};

export const EMPLOYEE_STATUS_VI: Record<string, string> = {
  ACT: "Đang hoạt động",
  INA: "Ngừng hoạt động",
  DEL: "Đã xóa",
  EXP: "Hết hiệu lực",
  SUS: "Tạm khóa"
};

export const EMPLOYEE_GENDER_VI: Record<string, string> = {
  Male: "Nam",
  Female: "Nữ",
  Other: "Khác"
};

export const EMPLOYEE_MARITAL_STATUS_VI: Record<string, string> = {
  S: "Độc thân",
  M: "Đã kết hôn",
  D: "Đã ly hôn",
  W: "Góa"
};

// Map database columns to camelCase for sorting
export const EMPLOYEE_COLUMN_DB_MAP: Record<string, string> = {
  id: "Id",
  userId: "UserId",
  userName: "UserName",
  employeeCode: "EmployeeCode",
  firstName: "FirstName",
  lastName: "LastName",
  fullName: "FullName",
  dateOfBirth: "DateOfBirth",
  gender: "Gender",
  nationalId: "NationalId",
  address: "Address",
  phone: "Phone",
  email: "Email",
  maritalStatus: "MaritalStatus",
  status: "Status",
  createdOn: "CreatedOn",
  createdBy: "CreatedBy",
  modifiedOn: "ModifiedOn",
  modifiedBy: "ModifiedBy"
};
