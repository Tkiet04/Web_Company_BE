export const transformEmployeePosition = (position: any) => {
  const fields = [
    "Id",
    "EmployeeId",
    "PositionId",
    "DepartmentId",
    "ManagerId",
    "BuddyId",
    "ContractId",
    "StartDate",
    "EndDate",
    "IsProbation",
    "Note",
    "Status",
    "CreatedBy",
    "CreatedOn",
    "ModifiedBy",
    "ModifiedOn",
  ];

  return fields.reduce((acc: any, key: string) => {
    const camelKey = key.charAt(0).toLowerCase() + key.slice(1);
    const value = position[key];

    acc[camelKey] = typeof value === "bigint" ? value.toString() : value ?? null;
    return acc;
  }, {})};