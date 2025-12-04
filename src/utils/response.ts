import {
  BaseResponse,
  PageResponse,
  PaginationInfo,
} from "../types/response/base";
import { AppError } from "./AppError";
import { Response } from "express";

export class ResponseHelper {
  static success<T>(
    data: T,
    message = "Success",
    code = "SUCCESS",
    statusCode = 200
  ): BaseResponse<T> {
    return {
      succeeded: true,
      message,
      statusCode,
      code,
      data,
      errors: null,
    };
  }

  static error(
    message: string,
    code = "ERROR",
    statusCode = 500,
    errors: Record<string, string[]> | null = null
  ): BaseResponse<null> {
    return {
      succeeded: false,
      message,
      statusCode,
      code,
      data: null,
      errors,
    };
  }

  static validationError(
    errors: Record<string, string[]>,
    message = "Validation failed"
  ): BaseResponse<null> {
    return this.error(message, "VALIDATION_ERROR", 400, errors);
  }

  static paginated<T>(
    data: T[],
    pagination: PaginationInfo,
    message = "Success"
  ): PageResponse<T> {
    return {
      succeeded: true,
      message,
      statusCode: 200,
      code: "SUCCESS",
      data,
      errors: null,
      ...pagination,
    };
  }

  static fromAppError(err: AppError): BaseResponse<null> {
    return {
      succeeded: false,
      message: err.message,
      statusCode: err.statusCode,
      code: err.code,
      data: null,
      errors: err.metadata,
    };
  }
}

export function sendFileResponse(
  res: Response,
  file: { fileBuffer: Buffer; fileName: string; contentType: string }
) {
  res.setHeader('Content-Disposition', `attachment; filename=${file.fileName}`);
  res.setHeader('Content-Type', file.contentType);
  res.send(file.fileBuffer);
}
