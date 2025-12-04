import { Position } from "../../types/response/position";

export const transformPositionResponse = (position: any): Position => {
  return {
    Id: position.Id?.toString() ?? "",
    Code: position.Code,
    Title: position.Title,
    JobPurpose: position.JobPurpose,
    JobDescription: position.JobDescription,
    Responsibilities: position.Responsibilities,
    Requirements: position.Requirements,
    Skills: position.Skills,
    Qualifications: position.Qualifications,
    Kpi: position.Kpi,
    WorkingConditions: position.WorkingConditions,
    WorkingType: position.WorkingType,
    SalaryRange: position.SalaryRange,
    WorkLevel: position.WorkLevel,
    SalaryStructureId:
      position.SalaryStructureId != null
        ? position.SalaryStructureId.toString()
        : "",
    Authority: position.Authority,
    Benefits: position.Benefits,
    ManagementLevel: position.ManagementLevel,
    Notes: position.Notes,
    Status: position.Status,
  };
};
