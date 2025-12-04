import { Role } from "../../types/response";
import { User, UserWithRolesResponse } from "../../types/response/user";
import { EmployeePositionData } from "../../types/response/employeePosition";

/**
 * Transform raw user data from database to UserResponse format
 */
export const transformUserResponse = (user: any): User => {
  return {
    id: user.Id.toString(),
    userName: user.UserName,
    email: user.Email,
    displayName: user.DisplayName || undefined,
    phone: user.Phone || undefined,
    isEmailConfirmed: user.IsEmailConfirmed || false,
    isPhoneConfirmed: user.IsPhoneConfirmed || false,
    roleName: user.RoleName || null,
    status: user.Status,
    mustChangePassword: user.MustChangePassword || false,
    createdOn: user.CreatedOn,
    createdBy: user.CreatedBy || undefined,
    modifiedOn: user.ModifiedOn || undefined,
    modifiedBy: user.ModifiedBy || undefined,
  };
};

/**
 * Transform raw role data from database to Role format
 */
export const transformRoleResponse = (role: any): Role => {
  return {
    id: role.Id.toString(),
    name: role.Name,
    description: role.Description,
    status: role.Status,
    createdOn: role.CreatedOn,
    createdBy: role.CreatedBy,
    isSystemRole: role.IsSystemRole,
  };
};

/**
 * Transform raw user data with roles from database to UserWithRolesResponse format
 */
export const transformUserWithRolesResponse = (
  user: any,
  roles: any[] = []
): UserWithRolesResponse => {
  return {
    id: user.Id.toString(),
    userName: user.UserName!,
    email: user.Email!,
    phone: user.Phone!,
    isEmailConfirmed: user.IsEmailConfirmed!,
    isPhoneConfirmed: user.IsPhoneConfirmed!,
    status: user.Status,
    mustChangePassword: user.MustChangePassword || false,
    createdOn: user.CreatedOn || undefined,
    createdBy: user.CreatedBy || undefined,
    modifiedOn: user.ModifiedOn || undefined,
    modifiedBy: user.ModifiedBy || undefined,
    roles: roles.map(transformRoleResponse),
  };
};

/**
 * Transform raw employee with position data from database to API response format
 */
export const transformEmployeeWithPositionResponse = (emp: any): EmployeePositionData => ({
  id: emp.Id.toString(),
  employeeCode: emp.EmployeeCode,
  fullName: emp.FullName,
  position: emp.PositionTitle ? {
    id: emp.PositionId?.toString() || null,
    title: emp.PositionTitle,
    code: emp.PositionCode,
  } : null,
  department: emp.DepartmentName ? {
    id: emp.DepartmentId?.toString() || null,
    name: emp.DepartmentName,
    code: emp.DepartmentCode,
  } : null,
  startDate: emp.StartDate ?? undefined,
  managerName: emp.ManagerName || null,
  isProbation: emp.IsProbation || false,
});