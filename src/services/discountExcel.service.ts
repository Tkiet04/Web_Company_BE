import { exportFile } from "../utils/excel/excel.utils";
import { ExcelMapper } from "../utils/excel/excelMapper";
import {
  ExcelTemplate,
  DISCOUNT_IMPORT_GUIDE,
  DISCOUNT_IMPORT_COLUMNS,
  DISCOUNT_IMPORT_SAMPLE,
} from "../utils/excel/excelTemplate";
import { discountDb, productDb } from "../db";
import { AppError } from "../utils/AppError";
import {
  DiscountExcelExportRequest,
  DiscountImportRow,
  ImportResult,
} from "../types/request/discountExcel";
import { DiscountExcelImportSummary } from "../types/response/discountExcel";   
import {
  DISCOUNT_VALID_COLUMNS,
  DISCOUNT_VALID_STATUSES,
} from "../constant";
import { BaseListRequest } from "../types/request";
import { DiscountValidColumn, DiscountValidStatus } from "../constant/discountExcel.constant";
import { ResponseHelper } from "../utils/response";
import { validateImportDiscountRow } from "../middleware/validation.middleware";

type DuplicateError = { index: number; error: string };

function validateColumns(columns: DiscountValidColumn[]): void {
  if (!Array.isArray(columns) || columns.length === 0) {
    throw new AppError("Danh sách cột export không được để trống", 400);
  }

  const invalidColumns = columns.filter((col) => !DISCOUNT_VALID_COLUMNS.includes(col));
  if (invalidColumns.length > 0) {
    throw new AppError(
      `Cột không hợp lệ: ${invalidColumns.join(
        ", "
      )}. Các cột hợp lệ: ${DISCOUNT_VALID_COLUMNS.join(", ")}`,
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
    
    const invalidStatuses = statusList.filter(status => !DISCOUNT_VALID_STATUSES.includes(status as DiscountValidStatus));
    if (invalidStatuses.length > 0) {
      throw new AppError(
        `Trạng thái không hợp lệ: ${invalidStatuses.join(", ")}. Chỉ hỗ trợ: ${DISCOUNT_VALID_STATUSES.join(", ")}`,
        400
      );
    }
  }
}

// Validation function moved to validation.middleware.ts

function checkDuplicateDiscountInExcelFile(
  discountsData: DiscountImportRow[]
): DuplicateError[] {
  const errors: DuplicateError[] = [];
  const seenDiscounts = new Set<string>();

  for (let i = 0; i < discountsData.length; i++) {
    const discount = discountsData[i];
    
    const discountKey = JSON.stringify({
      name: discount.name.trim(),
      productCode: discount.productCode.trim(),
      description: discount.description?.trim() || '',
      discountValue: discount.discountValue,
      discountType: discount.discountType,
      minQuantity: discount.minQuantity,
      note: discount.note?.trim() || '',
      validFrom: discount.validFrom,
      validTo: discount.validTo && discount.validTo !== "Invalid Date" ? discount.validTo : undefined
    });
    
    if (seenDiscounts.has(discountKey)) {
      errors.push({ index: i, error: "Chiết khấu đã tồn tại trong file excel" });
    } else {
      seenDiscounts.add(discountKey);
    }
  }

  return errors;
}

export const importDiscounts = async (rows: DiscountImportRow[], createdBy: string) => {
  const results: ImportResult[] = new Array(rows.length);
  
  const discountCountExcelDuplicateErrors = checkDuplicateDiscountInExcelFile(rows);
  const errorsByIndex = new Map<number, string[]>();
  
  discountCountExcelDuplicateErrors.forEach(error => {
    if (!errorsByIndex.has(error.index)) {
      errorsByIndex.set(error.index, []);
    }
    errorsByIndex.get(error.index)!.push(error.error);
  });
  
  errorsByIndex.forEach((errors, index) => {
    results[index] = {
      ...rows[index],
      success: false,
      row: index + 1,
      errors: errors
    };
  });
  
  const validRows: { index: number; data: any }[] = [];
  
  for (let i = 0; i < rows.length; i++) {
    if (errorsByIndex.has(i)) {
      continue;
    }
    
    const row = rows[i];
    const validationErrors = validateImportDiscountRow(row);
    
    if (row.discountType === "PERCENTAGE" && row.discountValue > 50) {
      validationErrors.push("Giá trị chiết khấu phần trăm không được vượt quá 50%");
    } else if (row.discountType === "FIXED_AMOUNT" && row.discountValue > 10000000000) {
      validationErrors.push("Giá trị chiết khấu cố định không được vượt quá 10 tỷ VNĐ");
    }
    
    if (validationErrors.length > 0) {
      results[i] = {
        ...row,
        success: false,
        row: i + 1,
        errors: validationErrors
      };
      continue;
    }
    
    validRows.push({
      index: i,
      data: {
        name: row.name.trim(),
        productCode: row.productCode.trim(),
        description: row.description?.trim() || '',
        discountValue: row.discountValue,
        discountType: row.discountType,
        minQuantity: row.minQuantity,
        note: row.note?.trim() || '',
        validFrom: row.validFrom,
        validTo: row.validTo && row.validTo !== "Invalid Date" ? row.validTo : undefined,
        createdBy: createdBy || row.createdBy?.trim() || ''
      }
    });
  }
  
  if (validRows.length > 0) {
    try {
      const bulkData = validRows.map(item => item.data);
      await discountDb.bulkCreateDiscounts(bulkData);
      
      validRows.forEach(item => {
        results[item.index] = {
          ...rows[item.index],
          success: true,
          row: item.index + 1,
          errors: []
        };
      });
      
    } catch (error: any) {
      for (const item of validRows) {
        try {
          await discountDb.bulkCreateDiscounts([item.data]);
          results[item.index] = {
            ...rows[item.index],
            success: true,
            row: item.index + 1,
            errors: []
          };
        } catch (individualError: any) {
          const errorMessage = individualError.message || 'Lỗi không xác định';
          results[item.index] = {
            ...rows[item.index],
            success: false,
            row: item.index + 1,
            errors: [errorMessage]
          };
        }
      }
    }
  }
  
  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success).length;
  const totalCount = results.length;

  const summary: DiscountExcelImportSummary = {
    total: totalCount,
    success: successCount,
    failure: failureCount
  };

  const message = successCount === totalCount 
    ? `Import thành công: ${successCount} chiết khấu đã được thêm`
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
};

async function getDiscountsForExport(options: DiscountExcelExportRequest) {
  const { filters = {} } = options;
  const { pageNum = 1, pageSize = Number.MAX_SAFE_INTEGER } = filters;
  const pageResult = await discountDb.findAllDiscounts({
    ...filters,
    pageNum,
    pageSize,
  });
  return pageResult.data || [];
}

export const exportDiscountsAndGenerateExcelFile = async (
  options: DiscountExcelExportRequest
) => {
  const {
    format = "xlsx",
    columns = [],
    withHeader = true,
    filters = {},
  } = options;

  validateColumns(columns);
  validateFilters(filters);

  const data = await getDiscountsForExport(options);
  const mappedData = data
    .map((discount) => ExcelMapper.mapDiscountToExportRow(discount, columns))
    .map((row) => ExcelMapper.mapDiscountExportToVi(row));

  const columnHeaders = ExcelMapper.getDiscountColumnHeaders();
  const { fileBuffer, fileName, contentType } = await exportFile(
    format,
    mappedData,
    columns,
    columnHeaders,
    "discounts",
    "discounts",
    withHeader
  );

  return { fileBuffer, fileName, contentType };
};

export const generateDiscountImportTemplateExcel = async () => {
  const fileBuffer = await ExcelTemplate.generateImportTemplate(
    DISCOUNT_IMPORT_COLUMNS,
    DISCOUNT_IMPORT_SAMPLE,
    DISCOUNT_IMPORT_GUIDE
  );
  const fileName = "discount_import_template.xlsx";
  const contentType =
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  return { fileBuffer, fileName, contentType };
};