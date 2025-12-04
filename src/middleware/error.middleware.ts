// 📁 middlewares/error.middleware.ts
import { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import { ResponseHelper } from "../utils/response";
import logger from "../config/logger.config";
import { AppError } from "../utils/AppError";
import jwt from "jsonwebtoken";

export const errorHandler: ErrorRequestHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  logger.error("Unhandled error:", err);

  if (res.headersSent) {
    return next(err);
  }

  // Ưu tiên xử lý lỗi AppError
  if (err instanceof AppError) {
    res.status(err.statusCode).json(ResponseHelper.fromAppError(err));
  }

  // Xử lý lỗi JWT
  if (err instanceof jwt.JsonWebTokenError) {
    res
      .status(401)
      .json(ResponseHelper.error("Invalid or expired token", "TOKEN_INVALID"));
  }

  // Prisma Error
  if (err.code === "P2002") {
    res
      .status(409)
      .json(ResponseHelper.error("Duplicate field value", "DUPLICATE_ERROR"));
  }

  if (err.code === "P2025") {
    res.status(404).json(ResponseHelper.error("Record not found", "NOT_FOUND"));
  }

  if (err.name === "ValidationError") {
    res
      .status(400)
      .json(
        ResponseHelper.error(
          "Validation failed",
          "VALIDATION_ERROR",
          err.errors
        )
      );
  }

  if (err.name === "CastError") {
    res
      .status(400)
      .json(ResponseHelper.error("Invalid ID format", "INVALID_ID"));
  }

  res
    .status(500)
    .json(
      ResponseHelper.error(
        err.message || "Internal server error",
        "INTERNAL_ERROR",
        process.env.NODE_ENV === "development" ? err.stack : null
      )
    );
};
