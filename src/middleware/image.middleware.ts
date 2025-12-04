import multer from "multer";
import path from "path";
import fs from "fs";
import { Request, Response, NextFunction } from "express";
import { ResponseHelper } from "../utils/response";

const maxSize = 5 * 1024 * 1024; // 5MB
const uploadsDir = path.join(__dirname, "../Uploads");

// Create uploads directory if it doesn't exist
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch (err) {
  console.error({
    succeeded: false,
    message: "Không thể tạo thư mục lưu trữ ảnh uploads.",
    code: "ERR_CREATE_UPLOADS_DIR",
    data: null,
    errors: err instanceof Error ? err.message : err,
  });
  process.exit(1);
}

export const imageSizeLimit = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const contentLength = parseInt(req.headers["content-length"] || "0");

  if (contentLength > maxSize) {
    res
      .status(413)
      .json(
        ResponseHelper.error(
          "File ảnh quá lớn, vui lòng tải lên file nhỏ hơn 5MB",
          "ERR_IMAGE_TOO_LARGE"
        )
      );
    return;
  }

  next();
};

const multerUpload = multer({
  dest: uploadsDir,
  limits: { fileSize: maxSize },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/heic",
      "image/heif",
    ];
    const mimetype = allowedMimeTypes.includes(file.mimetype.toLowerCase());
    const extname = /\.(jpe?g|png|heic|heif)$/i.test(
      path.extname(file.originalname)
    );

    if (mimetype && extname) {
      return cb(null, true);
    }

    const err = new Error(
      "File ảnh sai định dạng. Chỉ chấp nhận .jpg, .jpeg, .png, .heic, .heif"
    );
    (err as any).code = "ERR_INVALID_IMAGE_TYPE";
    cb(err);
  },
});

export const uploadSingleImage = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const singleUpload = multerUpload.single("image");

  singleUpload(req, res, (err: any) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res
          .status(400)
          .json(
            ResponseHelper.error(
              "Chỉ cho phép upload 1 ảnh duy nhất.",
              "ERR_UNEXPECTED_FILE"
            )
          );
      }

      if (err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(413)
          .json(
            ResponseHelper.error(
              "File ảnh quá lớn. Giới hạn là 5MB.",
              "ERR_IMAGE_TOO_LARGE"
            )
          );
      }

      return res
        .status(400)
        .json(ResponseHelper.error("Lỗi upload file", "ERR_UPLOAD_FAILED"));
    } else if (err && err.code === "ERR_INVALID_IMAGE_TYPE") {
      return res
        .status(400)
        .json(ResponseHelper.error(err.message, "ERR_INVALID_IMAGE_TYPE"));
    } else if (err) {
      return res
        .status(400)
        .json(
          ResponseHelper.error(
            "Lỗi không xác định khi upload ảnh",
            "UNKNOWN_UPLOAD_ERROR"
          )
        );
    }

    if (!req.file) {
      return res
        .status(400)
        .json(
          ResponseHelper.error(
            "Vui lòng cung cấp một file ảnh",
            "ERR_NO_FILE_UPLOADED"
          )
        );
    }

    next();
  });
};

export const uploadMultipleImages = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const multipleUpload = multerUpload.array("images", 4);

  multipleUpload(req, res, (err: any) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res
          .status(400)
          .json(
            ResponseHelper.error(
              "Chỉ cho phép upload tối đa 4 ảnh.",
              "ERR_UNEXPECTED_FILE"
            )
          );
      }

      if (err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(413)
          .json(
            ResponseHelper.error(
              "File ảnh quá lớn. Giới hạn là 5MB.",
              "ERR_IMAGE_TOO_LARGE"
            )
          );
      }

      return res
        .status(400)
        .json(ResponseHelper.error("Lỗi upload file", "ERR_UPLOAD_FAILED"));
    } else if (err && err.code === "ERR_INVALID_IMAGE_TYPE") {
      return res
        .status(400)
        .json(ResponseHelper.error(err.message, "ERR_INVALID_IMAGE_TYPE"));
    } else if (err) {
      return res
        .status(400)
        .json(
          ResponseHelper.error(
            "Lỗi không xác định khi upload ảnh",
            "UNKNOWN_UPLOAD_ERROR"
          )
        );
    }

    if (!req.files || req.files.length === 0) {
      return res
        .status(400)
        .json(
          ResponseHelper.error(
            "Vui lòng cung cấp ít nhất một file ảnh",
            "ERR_NO_FILE_UPLOADED"
          )
        );
    }

    next();
  });
};

// Flexible upload middleware for any field names (used in product routes)
export const uploadAny = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const anyUpload = multerUpload.any();

  anyUpload(req, res, (err: any) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(413)
          .json(
            ResponseHelper.error(
              "File ảnh quá lớn. Giới hạn là 5MB.",
              "ERR_IMAGE_TOO_LARGE"
            )
          );
      }

      return res
        .status(400)
        .json(ResponseHelper.error("Lỗi upload file", "ERR_UPLOAD_FAILED"));
    } else if (err && err.code === "ERR_INVALID_IMAGE_TYPE") {
      return res
        .status(400)
        .json(ResponseHelper.error(err.message, "ERR_INVALID_IMAGE_TYPE"));
    } else if (err) {
      return res
        .status(400)
        .json(
          ResponseHelper.error(
            "Lỗi không xác định khi upload ảnh",
            "UNKNOWN_UPLOAD_ERROR"
          )
        );
    }

    next();
  });
};

// Legacy function for backward compatibility
export const uploadMultipleImage = uploadMultipleImages;
  