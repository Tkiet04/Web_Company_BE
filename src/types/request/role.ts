import { BaseListRequest } from "./base";

export interface GetAllRolesRequest extends BaseListRequest {
  name?: string;
  isSystemRole?: boolean;
}

export interface CreateRoleRequest {
  name: string;
  description: string;
  isSystemRole: boolean;
}

export interface RoleAssignment {
  userId: string;
  roleId: string;
  expiresAt: Date;
}

export type UpdateRoleRequest = CreateRoleRequest & { id: string };
