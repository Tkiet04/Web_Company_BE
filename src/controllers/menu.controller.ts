import { AuthenticatedRequest } from "../types/request";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { Response } from "express";
import * as menuService from "../services/menu.service";

export const getFunctionMenu = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await menuService.getFunctionMenu(req);
    res.status(result.statusCode).json(result);
  },
  "GET_FUNCTION_MENU_ERROR"
);
