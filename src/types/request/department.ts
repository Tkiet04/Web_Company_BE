export interface CreateDepartmentRequest {
  code: string;
  name: string;
  parentId?: string;
  leaderId?: string;
  departmentType?: string;
  description?: string;
  location?: string;
}

export interface UpdateDepartmentRequest {
  code: string;
  name: string;
  parentId?: string;
  leaderId?: string;
  departmentType?: string;
  status?: string;
  description?: string;
  location?: string;
}
