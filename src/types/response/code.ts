import { PageResponse, BaseResponse } from "./base";

export interface Code {
  Id: string;
  Code: string;
  CodeTypeId: string;
  Value?: string | null;
  Description?: string | null;
  Status?: string | null;
  CreatedOn?: Date | null;
  CreatedBy?: string | null;
  CanDelete?: boolean | null;
  CanEdit?: boolean | null;
  DisplayAs?: string | null;
  PId?: string | null;
  ValueType?: string | null;
  Sequence?: number | null;
}

export type GetAllCodesResponse = PageResponse<Code>;
export type GetCodesByTypeResponse = BaseResponse<Code[]>;
export type GetCodeByIdResponse = BaseResponse<Code>;
export type CreateCodeResponse = BaseResponse<Code>;
export type UpdateCodeResponse = BaseResponse<Code>;
export type DeleteCodeResponse = BaseResponse<null>;