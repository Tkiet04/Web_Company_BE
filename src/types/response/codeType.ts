import { PageResponse, BaseResponse } from "./base";

export interface CodeType {
  Id: string;
  Name?: string;
  Description?: string;
  Status?: string;
  CanDelete?: boolean;
  CanEdit?: boolean;
  Group?: string;
  Note?: string;
  CreatedOn?: Date;
  CreatedBy?: string;
}
export interface Group {
  GroupName: string;
}


export type GetAllCodeTypesGroupedResponse = BaseResponse<
  {
    Group: string;
    CodeTypes: CodeType[];
  }[]
>;

export type GetAllCodeTypesResponse = PageResponse<CodeType | []>;
export type GetAllGroupedResponse = BaseResponse<Group[]>;