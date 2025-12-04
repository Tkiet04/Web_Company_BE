import { validateImportEmployeeRow } from "../middleware/validation.middleware";
import { exportFile } from "../utils/excel/excel.utils";
import { EmployeeExcelMapper } from "../utils/excel/employeeExcelMapper";
import {
  EMPLOYEE_IMPORT_GUIDE,
  EMPLOYEE_IMPORT_COLUMNS,
  EMPLOYEE_IMPORT_SAMPLE,
} from "../utils/excel/employeeExcelTemplate";
import * as employeeDb from "../db/employee.db-prisma";
import { AppError } from "../utils/AppError";
import {
  EmployeeExcelImportRequest,
  EmployeeImportResult,
  EmployeeExcelExportRequest,
  EmployeeImportRow,
  EmployeeImportViRow,
} from "../types/request/employeeExcel";
import { ExportFileResult } from "../types/response/userExcel";
import {
  EMPLOYEE_VALID_COLUMNS,
  EmployeeValidColumn,
  EMPLOYEE_VALID_STATUSES,
  EMPLOYEE_VALID_SEARCH_FIELDS,
  EmployeeValidSearchField,
  EMPLOYEE_VALID_SORT_DIRECTIONS,
  EMPLOYEE_MIN_EXCEL_EXPORT_PAGE_SIZE,
  EMPLOYEE_MAX_EXCEL_EXPORT_PAGE_SIZE,
  EMPLOYEE_IMPORT_CONFIG,
} from "../constant/employeeExcel.constant";
import { BaseListRequest } from "../types/request";
import { CreateEmployeeRequest } from "../types/request/employee";
import { Employee } from "../types/response/employee";

type DuplicateError = { index: number; error: string };
type BatchResult = { success: boolean; employee?: Employee | null; error?: string };

function validateColumns(columns: EmployeeValidColumn[]): void {
  if (!Array.isArray(columns) || columns.length === 0) {
    throw new AppError("Danh sách cột export không được để trống", 400);
  }

  const invalidColumns = columns.filter((col) => !EMPLOYEE_VALID_COLUMNS.includes(col));
  if (invalidColumns.length > 0) {
    throw new AppError(
      `Cột không hợp lệ: ${invalidColumns.join(
        ", "
      )}. Các cột hợp lệ: ${EMPLOYEE_VALID_COLUMNS.join(", ")}`,
      400
    );
  }
}

function validateFilters(filters: BaseListRequest): void {
  if (filters.status && !EMPLOYEE_VALID_STATUSES.includes(filters.status as any)) {
    throw new AppError(
      `Trạng thái không hợp lệ. Chỉ hỗ trợ: ${EMPLOYEE_VALID_STATUSES.join(", ")}`,
      400
    );
  }

  if (
    filters.searchBy &&
    !EMPLOYEE_VALID_SEARCH_FIELDS.includes(filters.searchBy as EmployeeValidSearchField)
  ) {
    throw new AppError(
      `Trường tìm kiếm không hợp lệ. Chỉ hỗ trợ: ${EMPLOYEE_VALID_SEARCH_FIELDS.join(
        ", "
      )}`,
      400
    );
  }

  if (
    filters.sortDirection &&
    !EMPLOYEE_VALID_SORT_DIRECTIONS.includes(filters.sortDirection)
  ) {
    throw new AppError(
      `Thứ tự sắp xếp không hợp lệ. Chỉ hỗ trợ: ${EMPLOYEE_VALID_SORT_DIRECTIONS.join(
        ", "
      )}`,
      400
    );
  }

  if (
    filters.pageNum !== undefined &&
    filters.pageNum !== null &&
    (filters.pageNum < 1 || !Number.isInteger(filters.pageNum))
  ) {
    throw new AppError("Số trang phải là số nguyên dương và lớn hơn 0", 400);
  }

  if (
    !filters.pageSize ||
    filters.pageSize <= EMPLOYEE_MIN_EXCEL_EXPORT_PAGE_SIZE ||
    filters.pageSize > EMPLOYEE_MAX_EXCEL_EXPORT_PAGE_SIZE
  ) {
    throw new AppError(
      `Kích thước trang phải từ ${EMPLOYEE_MIN_EXCEL_EXPORT_PAGE_SIZE + 1} đến ${EMPLOYEE_MAX_EXCEL_EXPORT_PAGE_SIZE}`,
      400
    );
  }
}

export const exportEmployeesToExcel = async (
  request: EmployeeExcelExportRequest
): Promise<ExportFileResult> => {
  const { columns, ...filters } = request;

  validateColumns(columns);
  validateFilters(filters);

  try {
    const { data: employees, total } = await employeeDb.findAllEmployees(filters);
    
    if (!employees || employees.length === 0) {
      throw new AppError("Không có dữ liệu để export", 404);
    }

    const exportData = employees.map((employee) => 
      EmployeeExcelMapper.toExportRow(employee)
    );

    const result = await exportFile(
      'xlsx',
      exportData,
      Object.keys(exportData[0] || {}),
      {},
      "employees",
      "Employees"
    );
    
    return result;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Lỗi khi export dữ liệu nhân viên", 500);
  }
};

export const getEmployeeImportTemplate = async (): Promise<ExportFileResult> => {
  try {
    const templateData = {
      guide: EMPLOYEE_IMPORT_GUIDE,
      columns: EMPLOYEE_IMPORT_COLUMNS,
      sampleData: EMPLOYEE_IMPORT_SAMPLE,
    };

    const result = await exportFile(
      'xlsx',
      templateData.sampleData,
      Object.keys(templateData.sampleData[0] || {}),
      {},
      "employee_import_template",
      "Template"
    );
    
    return result;
  } catch (error) {
    throw new AppError("Lỗi khi tạo template import nhân viên", 500);
  }
};

async function checkDuplicates(
  employees: EmployeeImportRow[]
): Promise<DuplicateError[]> {
  const duplicateErrors: DuplicateError[] = [];
  const seenEmployeeCodes = new Set<string>();
  const seenEmails = new Set<string>();
  const seenPhones = new Set<string>();
  const seenNationalIds = new Set<string>();

  for (let i = 0; i < employees.length; i++) {
    const employee = employees[i];

    // Check duplicate employee codes within file
    if (seenEmployeeCodes.has(employee.employeeCode)) {
      duplicateErrors.push({
        index: i,
        error: `Mã nhân viên '${employee.employeeCode}' bị trùng lặp trong file`
      });
    } else {
      seenEmployeeCodes.add(employee.employeeCode);
      
      // Check against database
      const existingCode = await employeeDb.isEmployeeCodeExists(employee.employeeCode);
      if (existingCode) {
        duplicateErrors.push({
          index: i,
          error: `Mã nhân viên '${employee.employeeCode}' đã tồn tại trong hệ thống`
        });
      }
    }

    // Check duplicate emails
    if (employee.email) {
      if (seenEmails.has(employee.email)) {
        duplicateErrors.push({
          index: i,
          error: `Email '${employee.email}' bị trùng lặp trong file`
        });
      } else {
        seenEmails.add(employee.email);
        
        const existingEmail = await employeeDb.isEmployeeEmailExists(employee.email);
        if (existingEmail) {
          duplicateErrors.push({
            index: i,
            error: `Email '${employee.email}' đã tồn tại trong hệ thống`
          });
        }
      }
    }

    // Check duplicate phones
    if (employee.phone) {
      if (seenPhones.has(employee.phone)) {
        duplicateErrors.push({
          index: i,
          error: `Số điện thoại '${employee.phone}' bị trùng lặp trong file`
        });
      } else {
        seenPhones.add(employee.phone);
        
        const existingPhone = await employeeDb.isEmployeePhoneExists(employee.phone);
        if (existingPhone) {
          duplicateErrors.push({
            index: i,
            error: `Số điện thoại '${employee.phone}' đã tồn tại trong hệ thống`
          });
        }
      }
    }

    // Check duplicate national IDs
    if (employee.nationalId) {
      if (seenNationalIds.has(employee.nationalId)) {
        duplicateErrors.push({
          index: i,
          error: `CMND/CCCD '${employee.nationalId}' bị trùng lặp trong file`
        });
      } else {
        seenNationalIds.add(employee.nationalId);
        
        const existingNationalId = await employeeDb.isEmployeeNationalIdExists(employee.nationalId);
        if (existingNationalId) {
          duplicateErrors.push({
            index: i,
            error: `CMND/CCCD '${employee.nationalId}' đã tồn tại trong hệ thống`
          });
        }
      }
    }
  }

  return duplicateErrors;
}

async function processEmployeeBatch(
  batch: EmployeeImportRow[],
  createdBy: string
): Promise<BatchResult[]> {
  const results: BatchResult[] = [];

  for (const employeeData of batch) {
    try {
      const createData: CreateEmployeeRequest = {
        employeeCode: employeeData.employeeCode,
        firstName: employeeData.firstName,
        lastName: employeeData.lastName,
        userId: employeeData.userId,
        userName: employeeData.userName,
        dateOfBirth: employeeData.dateOfBirth ? EmployeeExcelMapper.parseVietnameseDate(employeeData.dateOfBirth) : undefined,
        gender: employeeData.gender,
        nationalId: employeeData.nationalId,
        address: employeeData.address,
        phone: employeeData.phone,
        email: employeeData.email,
        maritalStatus: employeeData.maritalStatus,
      };

      const employee = await employeeDb.createEmployee(createData, createdBy);
      results.push({ success: true, employee });
    } catch (error) {
      results.push({
        success: false,
        error: error instanceof Error ? error.message : "Lỗi không xác định"
      });
    }
  }

  return results;
}

const delay = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const importEmployeesFromExcel = async (
  request: EmployeeExcelImportRequest,
  createdBy: string
): Promise<EmployeeImportResult> => {
  const { file } = request;

  if (!file) {
    throw new AppError("File import không được để trống", 400);
  }

  try {
    const workbook = require('xlsx').read(file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData: EmployeeImportViRow[] = require('xlsx').utils.sheet_to_json(worksheet);

    if (!rawData || rawData.length === 0) {
      throw new AppError("File không có dữ liệu hoặc định dạng không đúng", 400);
    }

    if (rawData.length > 1000) {
      throw new AppError("File không được vượt quá 1000 dòng", 400);
    }

    // Convert Vietnamese headers to English
    const employees: EmployeeImportRow[] = rawData.map(row => 
      EmployeeExcelMapper.fromVietnameseRow(row)
    );

    // Validate each row
    const validationErrors: Array<{row: number, data: EmployeeImportRow, errors: string[]}> = [];
    const validEmployees: EmployeeImportRow[] = [];

    for (let i = 0; i < employees.length; i++) {
      const employee = employees[i];
      const errors = validateImportEmployeeRow(employee);
      
      if (errors.length > 0) {
        validationErrors.push({
          row: i + 2, // +2 because row 1 is header, array is 0-indexed
          data: employee,
          errors
        });
      } else {
        validEmployees.push(employee);
      }
    }

    // Check for duplicates
    const duplicateErrors = await checkDuplicates(validEmployees);
    
    // Remove duplicates from valid list
    const employeesToCreate = validEmployees.filter((_, index) => 
      !duplicateErrors.some(dup => dup.index === index)
    );

    // Add duplicate errors to validation errors
    duplicateErrors.forEach(dup => {
      const existingErrorIndex = validationErrors.findIndex(e => e.row === dup.index + 2);
      if (existingErrorIndex >= 0) {
        validationErrors[existingErrorIndex].errors.push(dup.error);
      } else {
        validationErrors.push({
          row: dup.index + 2,
          data: validEmployees[dup.index],
          errors: [dup.error]
        });
      }
    });

    // Process in batches
    const batches: EmployeeImportRow[][] = [];
    for (let i = 0; i < employeesToCreate.length; i += EMPLOYEE_IMPORT_CONFIG.BATCH_SIZE) {
      batches.push(employeesToCreate.slice(i, i + EMPLOYEE_IMPORT_CONFIG.BATCH_SIZE));
    }

    let successCount = 0;
    const processingErrors: Array<{row: number, data: EmployeeImportRow, errors: string[]}> = [];

    for (const batch of batches) {
      const results = await processEmployeeBatch(batch, createdBy);
      
      results.forEach((result, index) => {
        const employeeIndex = employeesToCreate.indexOf(batch[index]);
        const originalRowIndex = employees.indexOf(batch[index]);
        
        if (result.success) {
          successCount++;
        } else {
          processingErrors.push({
            row: originalRowIndex + 2,
            data: batch[index],
            errors: [result.error || "Lỗi không xác định"]
          });
        }
      });

      // Add delay between batches to avoid overwhelming the database
      if (batches.length > 1) {
        await delay(EMPLOYEE_IMPORT_CONFIG.DELAY_BETWEEN_BATCHES);
      }
    }

    const allErrors = [...validationErrors, ...processingErrors];
    const totalFailed = allErrors.length;
    const totalProcessed = rawData.length;

    return {
      success: successCount > 0,
      message: successCount > 0 
        ? `Import thành công ${successCount}/${totalProcessed} nhân viên`
        : "Import thất bại, vui lòng kiểm tra lại dữ liệu",
      errors: [],
      summary: {
        total: totalProcessed,
        successful: successCount,
        failed: totalFailed
      },
      failedRows: allErrors
    };

  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      `Lỗi khi xử lý file import: ${error instanceof Error ? error.message : "Lỗi không xác định"}`,
      500
    );
  }
};
