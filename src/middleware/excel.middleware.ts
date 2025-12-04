import multer from "multer";
import { Request, Response, NextFunction } from "express";
import { ResponseHelper } from "../utils/response";
import { parseExcelFile } from "../utils/excel/excel.utils";
import { UserImportRow } from "../types/request/userExcel";
import { ExcelMapper } from "../utils/excel/excelMapper";
import { DiscountImportRow } from "../types/request/discountExcel";
import { ProductImportRow, ProductImportViRow } from "../types/request/productExcel";

const maxSize = 5 * 1024 * 1024; // 5MB

export const excelSizeLimit = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const contentLength = parseInt(req.headers["content-length"] || "0");
  if (contentLength > maxSize) {
    return res.status(413).json(
      ResponseHelper.error(
        "File Excel quá lớn, vui lòng tải lên file nhỏ hơn 5MB",
        "ERR_EXCEL_TOO_LARGE"
      )
    );
  }
  next();
};

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxSize },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = ['.csv', '.xlsx', '.xlsm'];
    const allowedMimeTypes = [
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel.sheet.macroEnabled.12',
      'application/vnd.ms-excel',
    ];
    const fileExtension = file.originalname.slice(file.originalname.lastIndexOf('.')).toLowerCase();
    const mimetype = allowedMimeTypes.includes(file.mimetype);
    const extname = allowedExtensions.includes(fileExtension);
    // Check file name validity (not empty, no special characters)
    const fileNameWithoutExt = file.originalname.replace(/\.[^/.]+$/, '');
    const validFileName = fileNameWithoutExt && /^[a-zA-Z0-9_\- ()]+$/.test(fileNameWithoutExt);
    if (mimetype && extname && validFileName) {
      return cb(null, true);
    }
    const err = new Error(
      "File Excel sai định dạng. Chỉ chấp nhận .csv, .xlsx, .xlsm và tên file không chứa ký tự đặc biệt"
    );
    (err as any).code = "ERR_INVALID_EXCEL_TYPE";
    cb(err);
  },
});

export const uploadSingleExcel = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const singleUpload = multerUpload.single("file");
  singleUpload(req, res, (err: any) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json(
          ResponseHelper.error(
            "Chỉ cho phép upload 1 file Excel duy nhất.",
            "ERR_UNEXPECTED_FILE"
          )
        );
      }
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json(
          ResponseHelper.error(
            "File Excel quá lớn. Giới hạn là 5MB.",
            "ERR_EXCEL_TOO_LARGE"
          )
        );
      }
      return res.status(400).json(ResponseHelper.error("Lỗi upload file", "ERR_UPLOAD_FAILED"));
    } else if (err && err.code === "ERR_INVALID_EXCEL_TYPE") {
      return res.status(400).json(ResponseHelper.error(err.message, "ERR_INVALID_EXCEL_TYPE"));
    } else if (err) {
      return res.status(400).json(
        ResponseHelper.error(
          "Lỗi không xác định khi upload file Excel",
          "UNKNOWN_UPLOAD_ERROR"
        )
      );
    }
    if (!req.file) {
      return res.status(400).json(
        ResponseHelper.error(
          "Vui lòng cung cấp một file Excel",
          "ERR_NO_FILE_UPLOADED"
        )
      );
    }
    if (req.file.size === 0) {
      return res.status(400).json(
        ResponseHelper.error(
          "File không có dữ liệu",
          "ERR_EMPTY_FILE"
        )
      );
    }
    next();
  });
};

interface ExcelValidatorConfig<T> {
  requiredHeaders: string[];
  mapper: (row: any) => T;
}

export const createExcelValidator = <T>(
  config: ExcelValidatorConfig<T>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.file) {
      return res.status(400).json(
        ResponseHelper.error(
          "Không có file được upload",
          "NO_FILE_UPLOADED",
          400
        )
      );
    }
    try {
      const { header, data } = parseExcelFile(req.file.buffer);

      const missing = config.requiredHeaders.filter(
        (col) => !header.includes(col)
      );
      if (missing.length > 0) {
        return res.status(400).json(
          ResponseHelper.error(
            `File thiếu cột: ${missing.join(
              ", "
            )}. Xin sử dụng đúng template của hệ thống`,
            "MISSING_COLUMNS",
            400
          )
        );
      }

      const extra = header.filter(
        (col) => !config.requiredHeaders.includes(col)
      );
      if (extra.length > 0) {
        return res.status(400).json(
          ResponseHelper.error(
            `File chứa cột không hợp lệ: ${extra.join(
              ", "
            )}. Xin sử dụng đúng template của hệ thống`,
            "EXTRA_COLUMNS",
            400
          )
        );
      }

      const mappedRows: T[] = data.map((row) => config.mapper(row));

      if (mappedRows.length === 0) {
        return res.status(400).json(
          ResponseHelper.error(
            `File không có dữ liệu để import`,
            "NO_IMPORT_DATA",
            400
          )
        );
      }

      req.body.parsedRows = mappedRows;
      next();
    } catch (error) {
      return res.status(400).json(
        ResponseHelper.error(
          `Lỗi khi phân tích file Excel. Vui lòng kiểm tra định dạng file và thử lại.`,
          "PARSE_ERROR",
          400
        )
      );
    }
  };
};

export const validateUserExcelContent = createExcelValidator<UserImportRow>({
  requiredHeaders: ["Tên đăng nhập", "Tên hiển thị", "Email", "Số điện thoại"],
  mapper: ExcelMapper.mapUserImportFromVi,
});

export const validateDiscountExcelContent = createExcelValidator<DiscountImportRow>({
  requiredHeaders: ["Tên chiết khấu", "Mã sản phẩm", "Mô tả", "Chiết khấu", "Loại chiết khấu", "Số lượng tối thiểu", "Ghi chú", "Ngày bắt đầu", "Ngày kết thúc"],
  mapper: ExcelMapper.mapDiscountImportFromVi,
});

export const validateProductExcelContent = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.file) {
    return res.status(400).json(
      ResponseHelper.error(
        "Không có file được upload",
        "NO_FILE_UPLOADED",
        400
      )
    );
  }
  try {
    const { header, data } = parseExcelFile(req.file.buffer);

    // Only require essential columns to allow re-import of exported files
    const requiredHeaders = ["Mã sản phẩm", "Loại sản phẩm", "Tên sản phẩm", "Đơn vị tính", "Danh mục (Id cách nhau bằng dấu ,)"]; // Required fields
    const missing = requiredHeaders.filter((col) => !header.includes(col));
    if (missing.length > 0) {
      return res.status(400).json(
        ResponseHelper.error(
          `File thiếu cột: ${missing.join(
            ", "
          )}. Xin sử dụng đúng template của hệ thống`,
          "MISSING_COLUMNS",
          400
        )
      );
    }

    // Allow any known product headers from mapper; don't reject exported columns
    const allowedHeaders = Object.values(ExcelMapper.getProductColumnHeaders());
    const extra = header.filter((col) => !allowedHeaders.includes(col));
    if (extra.length > 0) {
      return res.status(400).json(
        ResponseHelper.error(
          `File chứa cột không hợp lệ: ${extra.join(
            ", "
          )}. Xin sử dụng đúng template của hệ thống`,
          "EXTRA_COLUMNS",
          400
        )
      );
    }

    const mappedRows: ProductImportRow[] = data.map((row) =>
      ExcelMapper.mapProductImportFromVi(row as ProductImportViRow)
    );

    if (mappedRows.length === 0) {
      return res.status(400).json(
        ResponseHelper.error(
          `File không có dữ liệu để import`,
          "NO_IMPORT_DATA",
          400
        )
      );
    }

    req.body.parsedRows = mappedRows as any;
    next();
  } catch (error) {
    return res.status(400).json(
      ResponseHelper.error(
        `Lỗi khi phân tích file Excel. Vui lòng kiểm tra định dạng file và thử lại.`,
        "PARSE_ERROR",
        400
      )
    );
  }
};