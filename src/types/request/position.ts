export interface PositionRequest {
  Code: string;
  Title: string;
  JobPurpose: string;
  JobDescription: string;
  Responsibilities: string;
  Requirements: string;
  Skills: string;
  Qualifications: string;
  Kpi: string;
  WorkingConditions: string;
  WorkingType: string;
  SalaryRange: string;
  WorkLevel: string;
  SalaryStructureId: string;
  Authority: string;
  Benefits: string;
  ManagementLevel: string | null;
  Notes: string | null;
  Status: string;
}
export interface BasePosition {
  id: string;
  title: string;
}
