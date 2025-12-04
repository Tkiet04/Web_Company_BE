import { PageResponse, BaseResponse } from "./base";
import { Role } from "./role";

/**
 * Base user data structure
 */
export interface User {
  id: string;
  userName: string;
  email: string;
  displayName?: string;
  phone?: string;
  isEmailConfirmed: boolean;
  isPhoneConfirmed: boolean;
  roleName: string | null;
  status?: string | null;
  mustChangePassword: boolean;
  createdOn?: Date | null;
  createdBy?: string;
  modifiedOn?: Date;
  modifiedBy?: string;
}

/**
 * User with roles data structure
 */
export interface UserWithRolesResponse {
  id: string;
  userName: string;
  email: string;
  displayName?: string;
  phone?: string;
  isEmailConfirmed: boolean;
  isPhoneConfirmed: boolean;
  status: string;
  mustChangePassword: boolean;
  roles: Role[];
  createdOn: Date | null;
  createdBy?: string;
  modifiedOn?: Date;
  modifiedBy?: string;
}

export type GetAllUsersResponse = PageResponse<User>;
export type GetUserByIdResponse = BaseResponse<User>;
export type CreateUserResponse = BaseResponse<User>;
export type UpdateUserResponse = BaseResponse<User>;
export type DeleteUserResponse = BaseResponse<null>;
export type GetUserWithRoleResponse = BaseResponse<UserWithRolesResponse>;
export type UpdatePasswordResponse = BaseResponse<null>;
export type UnlockUserResponse = BaseResponse<User>;
