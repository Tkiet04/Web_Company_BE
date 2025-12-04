import { STATUS } from "../../constant";

interface CategoryDto {
  id: string;
  name: string;
  categoryCode: string;
  pid: string;
  description: string;
  note: string;
  level: number;
  status: string;
  createdBy: string;
  createdOn: string;
  modifiedBy: string;
  modifiedOn: string;
}

export const transformCategoryModel = (model: any): CategoryDto => {
  return {
    id: String(model.Id),
    name: model.Name || "",
    categoryCode: model.CategoryCode || "",
    pid: model.PId ? model.PId.toString() : "",
    description: model.Description || "",
    note: model.Note || "",
    level: model.Level ?? 0,
    status: model.Status || STATUS.ACTIVE,
    createdBy: model.CreatedBy || "",
    createdOn: model.CreatedOn?.toISOString() || "",
    modifiedBy: model.ModifiedBy || "",
    modifiedOn: model.ModifiedOn?.toISOString() || "",
  } as CategoryDto;
};

export const transformCategoryList = (rows: any[]): CategoryDto[] => {
  return rows.map(transformCategoryModel) as CategoryDto[];
};
