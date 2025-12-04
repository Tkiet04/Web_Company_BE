import XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { ExportFormat, ExcelColumnConfig } from '../../types/request/userExcel';
import { ExportFileResult } from '../../types/response/userExcel';
import { AppError } from '../AppError';
import dayjs from 'dayjs';
/**
 * Parse Excel file buffer to header and data
 * Generic function - can be used for any Excel file
 */
export function parseExcelFile(buffer: Buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return { header: [], data: [] };
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet['!ref']) return { header: [], data: [] };

  // Get header
  const range = XLSX.utils.decode_range(worksheet['!ref']);
  const header: string[] = [];
  for (let C = range.s.c; C <= range.e.c; ++C) {
    const cell = worksheet[XLSX.utils.encode_cell({ r: range.s.r, c: C })];
    header.push(cell ? cell.v : '');
  }

  // Get data
  const data = XLSX.utils.sheet_to_json(worksheet, { header: header, range: 1, defval: '' });
  return { header, data };
}

/**
 * Generate styled Excel file with custom configuration
 * Generic function - can be used for any entity
 */
export async function generateStyledExcelFile(
  data: any[],
  columns: ExcelColumnConfig[],
  sheetName = 'Sheet1',
  withHeader = true
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName);
  // Header row
  if (withHeader) {
    worksheet.addRow(columns.map(col => col.header));
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell(cell => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1976D2' }
      };
      cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 13 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' }
      };
    });
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: columns.length }
    };
  }

  // Data rows
  data.forEach(row => {
    worksheet.addRow(columns.map(col => row[col.key]));
  });

  worksheet.eachRow((row, rowNumber) => {
    if (withHeader && rowNumber === 1) return;
    row.eachCell(cell => {
      cell.font = { size: 12 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' }
      };
    });
  });

  // Auto width
  columns.forEach((col, idx) => {
    let maxLength = (withHeader ? (col.header.length || 10) : 10);
    worksheet.getColumn(idx + 1).eachCell({ includeEmpty: true }, cell => {
      const value = cell.value == null ? '' : String(cell.value);
      if (value.length > maxLength) maxLength = value.length;
    });
    worksheet.getColumn(idx + 1).width = col.width || Math.min(maxLength + 2, 40);
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Generate CSV file from data and columns
 * Generic function - can be used for any entity
 */
export function generateCsvFile(data: any[], columns: string[], headers: Record<string, string> = {}): Buffer {
  const csvHeaders = columns.map(col => headers[col] || col);
  const aoa = [csvHeaders, ...data.map(row => columns.map(col => row[col]))];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  return Buffer.from(csv, 'utf-8');
}

/**
 * Add styled sheet to workbook with custom header color
 * Helper function for multi-sheet workbooks
 */
export async function addStyledSheetToWorkbook(
  workbook: ExcelJS.Workbook,
  data: any[],
  columns: ExcelColumnConfig[],
  sheetName: string,
  headerColor = 'FF1976D2'
): Promise<void> {
  const sheetBuffer = await generateStyledExcelFile(data, columns, sheetName, true);
  const tempWorkbook = new ExcelJS.Workbook();
  await tempWorkbook.xlsx.load(sheetBuffer);
  const tempSheet = tempWorkbook.getWorksheet(sheetName);
  
  if (!tempSheet) return;
  
  const newSheet = workbook.addWorksheet(sheetName);
  
  // Copy rows and styling
  tempSheet.eachRow((row, rowNumber) => {
    const newRow = newSheet.addRow(row.values);
    newRow.eachCell((cell, colNumber) => {
      const originalCell = row.getCell(colNumber);
      cell.font = originalCell.font;
      cell.alignment = originalCell.alignment;
      cell.border = originalCell.border;
      
      // Override header color if specified
      if (rowNumber === 1 && headerColor !== 'FF1976D2') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerColor } };
      } else {
        cell.fill = originalCell.fill;
      }
    });
  });
  
  // Copy column widths
  tempSheet.columns.forEach((col, index) => {
    if (col.width) {
      newSheet.getColumn(index + 1).width = col.width;
    }
  });
  
  // Copy views and autoFilter
  if (tempSheet.views) newSheet.views = tempSheet.views;
  if (tempSheet.autoFilter) newSheet.autoFilter = tempSheet.autoFilter;
}

/**
 * Generic export file function
 * Can be used for any entity with custom configuration
 */
export async function exportFile(
  format: ExportFormat,
  data: any[],
  columns: string[],
  columnHeaders: Record<string, string> = {},
  fileName: string = 'export',
  sheetName: string = 'Data',
  withHeader = true
): Promise<ExportFileResult> {
  let fileBuffer: Buffer;
  let contentType = '';
  
  const formattedDate = dayjs().format('DD-MM-YYYY');
  const exportFileName = `${fileName}_export_${formattedDate}.${format}`;

  if (format === 'xlsx' || format === 'xlsm') {
    const columnConfigs: ExcelColumnConfig[] = columns.map(col => ({
      key: col,
      header: columnHeaders[col] || col
    }));
    
    fileBuffer = await generateStyledExcelFile(data, columnConfigs, sheetName, withHeader);
    contentType = format === 'xlsx' 
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'application/vnd.ms-excel.sheet.macroEnabled.12';
  } else if (format === 'csv') {
    fileBuffer = generateCsvFile(data, columns, columnHeaders);
    contentType = 'text/csv';
  } else {
    throw new AppError('Định dạng file không hỗ trợ', 400);
  }

  return { 
    fileBuffer, 
    fileName: exportFileName, 
    contentType 
  };
} 