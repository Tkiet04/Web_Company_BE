import { BaseResponse, PageResponse } from "./base";

export interface Role {
  id: string;
  name?: string | null;
  description?: string | null;
  isSystemRole: boolean;
  expiresAt?: Date | null;
  status?: string | null;
  createdOn?: Date | null;
  createdBy: string;
  modifiedOn?: Date | null;
  modifiedBy?: string | null;
  userCount?: number;
}

export interface UserRoleResponse {
  id: string;
  userId: string;
  roleId: string;
  createdOn: Date | null;
  createdBy: string;
  expiresAt: Date | null;
  status: string;
  modifiedOn?: Date | null;
  modifiedBy?: string | null;
}

export type GetAllRolesResponse = PageResponse<Role>;
export type GetRoleByIdResponse = BaseResponse<Role>;
export type CreateRoleResponse = BaseResponse<Role>;
export type UpdateRoleResponse = BaseResponse<Role>;
export type DeleteRoleResponse = BaseResponse<null>;

// Feature assignment role
export type AssignRoleResponse = BaseResponse<UserRoleResponse>;
export type GetRoleResponse = BaseResponse<Role | null>;
export type RemoveRoleResponse = BaseResponse<null>;
