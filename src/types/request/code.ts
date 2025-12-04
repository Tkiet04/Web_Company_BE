import { BaseListRequest } from "./base";

export interface GetAllCodesRequest extends BaseListRequest {
  codeTypeId?: string;
}

export interface GetCodesByTypeRequest {
  type?: string;
}

export interface CreateCodeRequest {
  Code: string;
  CodeTypeId: string;
  Value: string;
  Description?: string;
  Status?: string;
  CanDelete?: boolean;
  CanEdit?: boolean;
  DisplayAs?: string;
  PId?: string;
  ValueType?: string;
  Sequence?: number;
}

export interface UpdateCodeRequest {
  Code?: string;
  Value?: string;
  Description?: string;
  Status?: string;
  CanDelete?: boolean;
  CanEdit?: boolean;
  DisplayAs?: string;
  PId?: string;
  ValueType?: string;
  Sequence?: number;
}