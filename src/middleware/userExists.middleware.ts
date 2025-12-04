import { Request, Response, NextFunction } from "express";
import prisma from "../config/prisma.config";
import { ResponseHelper } from "../utils/response";

export const checkUserExists = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const userId = req.params.userId || req.body.userId;

  if (!userId || !/^\d+$/.test(userId)) {
    res
      .status(400)
      .json(ResponseHelper.error("Invalid userId", "INVALID_USER_ID"));
      return;
  }

  const user = await prisma.users.findUnique({
    where: { Id: BigInt(userId) },
  });

  if (!user) {
    res
      .status(404)
      .json(ResponseHelper.error("Người dùng không tồn tại", "USER_NOT_FOUND"));
      return;
  }

  next();
};
