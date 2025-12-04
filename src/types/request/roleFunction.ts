export interface AssignFunctionToRoleRequest {
    functionId: string;
    create: boolean;
    read: boolean;
    update: boolean;
    delete: boolean;
    status: string;
}

export type UpdateRoleFunctionRequest = AssignFunctionToRoleRequest;

export interface RoleInfo {
    Id: string;
    Name: string;
    Description: string;
    Status: string;
}