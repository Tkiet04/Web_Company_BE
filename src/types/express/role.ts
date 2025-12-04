export interface CreateRoleData {
    id: string;
    name: string;
    description: string;
    isSystemRole?: boolean;
    createdBy: string;
    createdOn?: Date;

}

export interface UpdateRoleData {
    id: string;
    name: string;
    description: string;
    isSystemRole?: boolean;
    status?: string;
    modifiedOn?: Date ;
    modifiedBy: string;
}
