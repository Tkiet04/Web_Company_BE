import { validateImportUserRow } from "../middleware/validation.middleware";
import { exportFile } from "../utils/excel/excel.utils";
import { ExcelMapper } from "../utils/excel/excelMapper";
import {
  ExcelTemplate,
  USER_IMPORT_GUIDE,
  USER_IMPORT_COLUMNS,
  USER_IMPORT_SAMPLE,
} from "../utils/excel/excelTemplate";
import { userDb } from "../db";
import { generateId } from "../utils/id.generator";
import { AppError } from "../utils/AppError";
import {
  UserExcelImportRequest,
  ImportResult,
  UserExcelExportRequest,
  UserImportRow,
} from "../types/request/userExcel";
import { ResponseHelper } from "../utils/response";
import {
  VALID_COLUMNS,
  ValidColumn,
  VALID_STATUSES,
  IMPORT_CONFIG,
  STATUS,
} from "../constant";
import { BaseListRequest } from "../types/request";
import { UserCreateData } from "../types/request/user";
import { User } from "../types/response/user";
import { UserExcelImportSummary } from "../types/response/userExcel";
import { getExcelErrorMessage } from "../utils/excel/excelError";
import { sendActivationEmailAsync } from "../services/user.service";
import { CodeStatus } from "../constant";


type DuplicateError = { index: number; error: string };
type BatchResult = { success: boolean; user?: User | null; error?: string };

function validateColumns(columns: ValidColumn[]): void {
  if (!Array.isArray(columns) || columns.length === 0) {
    throw new AppError("Danh sách cột export không được để trống", 400);
  }

  const invalidColumns = columns.filter((col) => !VALID_COLUMNS.includes(col));
  if (invalidColumns.length > 0) {
    throw new AppError(
      `Cột không hợp lệ: ${invalidColumns.join(
        ", "
      )}. Các cột hợp lệ: ${VALID_COLUMNS.join(", ")}`,
      400
    );
  }
}

function validateFilters(filters: BaseListRequest): void {
  if (filters.status) {
    let statusList: string[] = [];
    
    if (Array.isArray(filters.status)) {
      statusList = filters.status;
    } else {
      statusList = filters.status.split(",").map((s) => s.trim());
    }
    
    const invalidStatuses = statusList.filter(status => !VALID_STATUSES.includes(status as CodeStatus));
    if (invalidStatuses.length > 0) {
      throw new AppError(
        `Trạng thái không hợp lệ: ${invalidStatuses.join(", ")}. Chỉ hỗ trợ: ${VALID_STATUSES.join(", ")}`,
        400
      );
    }
  }
}

function checkDuplicateInExcelFile(
  usersData: UserImportRow[]
): DuplicateError[] {
  const errors: DuplicateError[] = [];
  const seenUsernames = new Set<string>();
  const seenEmails = new Set<string>();
  const seenPhones = new Set<string>();

  for (let i = 0; i < usersData.length; i++) {
    const user = usersData[i];
    
    if (seenUsernames.has(user.userName)) {
      errors.push({ index: i, error: "USERNAME_EXISTS_IN_EXCEL" });
    } else {
      seenUsernames.add(user.userName);
    }

    if (seenEmails.has(user.email)) {
      errors.push({ index: i, error: "EMAIL_EXISTS_IN_EXCEL" });
    } else {
      seenEmails.add(user.email);
    }

    if (user.phone && seenPhones.has(user.phone)) {
      errors.push({ index: i, error: "PHONE_EXISTS_IN_EXCEL" });
    } else if (user.phone) {
      seenPhones.add(user.phone);
    }
  }

  return errors;
}

function splitUsersIntoBatches(
  usersData: UserCreateData[],
  batchSize: number = IMPORT_CONFIG.BATCH_SIZE
): UserCreateData[][] {
  const batches: UserCreateData[][] = [];
  
  for (let i = 0; i < usersData.length; i += batchSize) {
    batches.push(usersData.slice(i, i + batchSize));
  }
  
  return batches;
}

async function processBatchWithDuplicateCheck(
  batchUsers: UserCreateData[]
): Promise<BatchResult[]> {
  const results: BatchResult[] = [];

  for (let i = 0; i < batchUsers.length; i++) {
    const userData = batchUsers[i];
    try {
      const duplicateCheck = await userDb.checkDuplicateUserForImport({
        userName: userData.userName,
        email: userData.email,
        phone: userData.phone
      });

      const errors: string[] = [];
      if (duplicateCheck.usernameExists) errors.push("USERNAME_EXISTS");
      if (duplicateCheck.emailExists) errors.push("EMAIL_EXISTS");
      if (duplicateCheck.phoneExists) errors.push("PHONE_EXISTS");

      if (errors.length > 0) {
        results.push({
          success: false,
          error: errors.length === 1 ? errors[0] : `MULTIPLE_DB_ERRORS:${errors.join(",")}`
        });
        continue;
      }

      let createdUser: any;
      if (duplicateCheck.can_restore) {
        createdUser = await userDb.restoreUser(duplicateCheck.user_id!, {
          displayName: userData.displayName,
          userName: userData.userName,
          email: userData.email,
          phone: userData.phone || "",
          status: STATUS.PENDING,
          modifiedBy: userData.createdBy || "",
        });
        if (createdUser) {
           setImmediate(() => sendActivationEmailAsync(createdUser).catch(error => error));
         }
       } else {
         createdUser = await userDb.createWithActivation(userData);
         if (createdUser) {
           setImmediate(() => sendActivationEmailAsync(createdUser).catch(error => error));
         }
       }

      if (createdUser) {
        results.push({ success: true, user: createdUser });
      } else {
        results.push({ success: false, error: "UNKNOWN_ERROR" });
      }
    } catch (error) {
      results.push({ success: false, error: "UNKNOWN_ERROR" });
    }
  }
  return results;
}

async function bulkCreateUsersWithActivation(
  usersData: UserCreateData[]
): Promise<BatchResult[]> {
 
  const excelDuplicateErrors = checkDuplicateInExcelFile(
    usersData.map(user => ({
      userName: user.userName,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone || ""
    }))
  );
  
  const allResults: BatchResult[] = new Array(usersData.length);
  
  const errorsByIndex = new Map<number, string[]>();
  excelDuplicateErrors.forEach(error => {
    if (!errorsByIndex.has(error.index)) {
      errorsByIndex.set(error.index, []);
    }
    errorsByIndex.get(error.index)!.push(error.error);
  });
  
  errorsByIndex.forEach((errors, index) => {
    allResults[index] = { 
      success: false, 
      error: errors.length === 1 ? errors[0] : `MULTIPLE_EXCEL_ERRORS:${errors.join(',')}` 
    };
  });
  
  const validUsers = usersData.filter((_, index) => 
    !errorsByIndex.has(index)
  );
  
  if (validUsers.length > 0) {
    const batches = splitUsersIntoBatches(validUsers, IMPORT_CONFIG.BATCH_SIZE);
    const batchResults: BatchResult[][] = [];
    for (const batch of batches) {
      const result = await processBatchWithDuplicateCheck(batch);
      batchResults.push(result);
    }
    
    if (batchResults.length < batches.length) {
        await new Promise(resolve => setTimeout(resolve, IMPORT_CONFIG.DELAY_BETWEEN_BATCHES));
    }

    let validIndex = 0;
    for (let i = 0; i < usersData.length; i++) {
      if (!errorsByIndex.has(i)) {
        allResults[i] = batchResults.flat()[validIndex];
        validIndex++;
      }
    }
  }
  return allResults;
}

export async function importUsers(rows: UserExcelImportRequest[], createdBy: string) {
  const results: ImportResult[] = new Array(rows.length);
  const userDataArray: UserCreateData[] = [];
  const validIndices: number[] = [];
  
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    
    const validationErrors = validateImportUserRow(row);
    if (validationErrors.length > 0) {
      results[i] = {
        ...row,
        success: false,
        row: i + 1,
        errors: validationErrors
      };
      continue;
    }
    
    const userData = {
      id: generateId(),
      userName: row.userName.trim(),
      displayName: row.displayName.trim(),
      email: row.email.trim().toLowerCase(),
      phone: row.phone?.trim(),
      createdBy,
    };
    
    userDataArray.push(userData);
    validIndices.push(i);
  }
  
  if (userDataArray.length > 0) {
    const dbResults = await bulkCreateUsersWithActivation(userDataArray);
    
    for (let i = 0; i < validIndices.length; i++) {
      const originalIndex = validIndices[i];
      const dbResult = dbResults[i];
      const row = rows[originalIndex];
      
      if (dbResult?.success) {
        results[originalIndex] = {
          ...row,
          success: true,
          row: originalIndex + 1,
          errors: []
        };
      } else {
        const errorMessage = getErrorMessage(dbResult?.error);
        results[originalIndex] = {
          ...row,
          success: false,
          row: originalIndex + 1,
          errors: [errorMessage]
        };
      }
    }
  }
  
  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success).length;
  const totalCount = results.length;

  const summary: UserExcelImportSummary = {
    total: totalCount,
    success: successCount,
    failure: failureCount
  };

  const message = successCount === totalCount 
    ? `Import thành công: ${successCount} người dùng đã được thêm`
    : successCount === 0 
    ? `Import thất bại: ${failureCount} lỗi xảy ra`
    : `Import một phần thành công: ${successCount} thành công, ${failureCount} thất bại`;

  return ResponseHelper.success(
    {
      results,
      summary,
    },
    message
  );
}

function getErrorMessage(errorCode?: string): string {
  return getExcelErrorMessage(errorCode);
}

async function getUsersForExport(options: UserExcelExportRequest) {
  const { filters = {} } = options;
  const { pageNum = 1, pageSize = Number.MAX_SAFE_INTEGER } = filters;
  const pageResult = await userDb.findAllUser({
    ...filters,
    pageNum,
    pageSize,
  });
  return pageResult.data || [];
}

export const exportUsersAndGenerateExcelFile = async (
  options: UserExcelExportRequest
) => {
  const {
    format = "xlsx",
    columns = [],
    withHeader = true,
    filters = {},
  } = options;

  validateColumns(columns);
  validateFilters(filters);

  const data = await getUsersForExport(options);
  const mappedData = data
    .map((user) => ExcelMapper.mapUserToExportRow(user, columns))
    .map((row) => ExcelMapper.mapUserExportToVi(row));

  const columnHeaders = ExcelMapper.getUserColumnHeaders();
  const { fileBuffer, fileName, contentType } = await exportFile(
    format,
    mappedData,
    columns,
    columnHeaders,
    "users",
    "users",
    withHeader
  );

  return { fileBuffer, fileName, contentType };
};

export const generateUserImportTemplateExcel = async () => {
  const fileBuffer = await ExcelTemplate.generateImportTemplate(
    USER_IMPORT_COLUMNS,
    USER_IMPORT_SAMPLE,
    USER_IMPORT_GUIDE
  );
  const fileName = "user_import_template.xlsx";
  const contentType =
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  return { fileBuffer, fileName, contentType };
};