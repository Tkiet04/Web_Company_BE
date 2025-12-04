import { getFunctionMenuDb } from "../db/function.db";
import { AuthenticatedRequest } from "../types/request";
import { FunctionMenuResponse } from "../types/response/menu";
import { buildMenuTree } from "../utils/menu";
import { ResponseHelper } from "../utils/response";

export const getFunctionMenu = async (
  req: AuthenticatedRequest
): Promise<FunctionMenuResponse> => {
  const userId = req.user.id;

  const functions = await getFunctionMenuDb(userId);
  const tree = buildMenuTree(functions);

  return ResponseHelper.success(tree, "Lấy menu thành công");
};
