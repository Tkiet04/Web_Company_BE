export interface CreateFunctionData {
  id: string;
  name: string | null;
  code: string;
  description?: string | null;
  module?: string;
  category?: string;
  pid?: string;
  level?: number;
  status?: string | null;
  createdBy: string;
  createdOn?: Date;
}

export interface UpdateFunctionData {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  module?: string;
  category?: string | null;
  status?: string | null;
  modifiedOn?: Date;
  modifiedBy: string;
}
