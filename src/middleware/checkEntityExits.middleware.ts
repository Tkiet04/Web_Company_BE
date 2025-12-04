import { Request, Response, NextFunction } from "express";
import prisma from "../config/prisma.config";
import { ResponseHelper } from "../utils/response";

// Ví dụ cách dùng: checkEntityExists("departments", "departmentId", "Phòng ban"),
export const checkEntityExists = (entity: string, key: string = "id", entityName: string) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    const id =
      (req.query && req.query[key]) ||
      (req.body && req.body[key]) ||
      (req.params && req.params[key]);

    if (!id) {
      return next();
    }

    try {
      const found = await (prisma as any)[entity].findUnique({
        where: { Id: BigInt(id) },
      });

      if (!found) {
        return res.status(404).json(
          ResponseHelper.error(`${entityName} không tồn tại`, `${entity.toUpperCase()}_NOT_FOUND`)
        );
      }
      return next();
    } catch (error) {
      return res.status(500).json(
        ResponseHelper.error("Internal server error", "INTERNAL_ERROR")
      );
    }
  };
};