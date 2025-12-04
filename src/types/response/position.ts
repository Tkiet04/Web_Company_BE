import { BaseResponse, PageResponse } from "./base";

export interface BasePosition {
  Id?: string;
  Code: string;
  Title: string;
}

export interface GetPositions extends BasePosition {
  JobPurpose: string;
  Skills: string;
  Status: string;
}

export interface Position extends GetPositions {
  JobDescription: string;
  Responsibilities: string;
  Requirements: string;
  Qualifications: string;
  Kpi: string;
  WorkingConditions: string;
  WorkingType: string;
  SalaryRange: string;
  WorkLevel: string;
  SalaryStructureId: string;
  Authority: string;
  Benefits: string;
  ManagementLevel?: string | null;
  Notes?: string | null;
}

export type GetPositionsResponse = PageResponse<GetPositions>;
export type AddPositionResponse = BaseResponse<Position>;
export type UpdatePositionResponse = BaseResponse<Position>;
