import { BaseResponse } from "./base";
import { RoleFunction as DBRoleFunction } from "../../db/roleFunction.db-prisma";
import { RoleInfo } from "../request/roleFunction";
import { Function } from "./function";

export type RoleFunctionDB = Pick<
  DBRoleFunction,
  "Id" | "FunctionId" | "TableName" | "Create" | "Read" | "Update" | "Delete"
> & { Status: string | null };

export interface RoleFunctionResponse {
  id?: string;
  functionId: string;
  functionName: string | null;
  functionCode: string | null;
  level?: number | null;
  parentId?: string | null;
  roleId?: string;
  tableName?: string | null;
  create: boolean | null;
  read: boolean | null;
  update: boolean | null;
  delete: boolean | null;
  status: string | null;
}

export interface RoleFunctionTreeNode {
  roleInfo?: RoleInfo;
  role_function?: RoleFunctionResponse;
  function?: Function;
  children?: RoleFunctionTreeNode[];
}

export interface FunctionBuilderNode {
  function?: Function;
  role_function?: RoleFunctionResponse;
  children?: { [key: string]: FunctionBuilderNode };
}

export interface FunctionWithRolePermission extends Function {
  role_function_id: string | null;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

export interface RoleFunctionSpResponse {
  id: bigint | null;
  functionId: bigint;
  functionName: string;
  functionCode: string;
  roleId: bigint;
  level: number;
  parentId: bigint | null;
  tableName: string | null;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
  status: string;
}

export type GetRoleFunctionsByRoleAndLevelResponse = BaseResponse<
  RoleFunctionResponse[]
>;
export type AssignFunctionResponse = BaseResponse<RoleFunctionResponse[]>;
export type DeleteRoleFunctionResponse = BaseResponse<null>;
export type UpdateRoleFunctionResponse = BaseResponse<null>;
export type GetFunctionsByUserResponse = BaseResponse<RoleFunctionTreeNode[]>;
export type GetFunctionsByRoleResponse = BaseResponse<{
  roleInfo: RoleInfo;
  functionTree: RoleFunctionTreeNode[];
}>;
export type GetAvailableFunctionsForRoleResponse = BaseResponse<
  RoleFunctionTreeNode[]
>;
