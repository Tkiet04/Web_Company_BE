import { Employee } from "../../types/response";

/**
 * Transform raw employee data from database to Employee format
 */
export const transformEmployeeResponse = (emp: any): Employee => {
  return {
    id: emp.Id.toString(),
    userId: emp.UserId ? emp.UserId.toString() : null,
    userName: emp.UserName,
    employeeCode: emp.EmployeeCode,
    firstName: emp.FirstName,
    lastName: emp.LastName,
    fullName: emp.FullName,
    dateOfBirth: emp.DateOfBirth,
    gender: emp.Gender,
    nationalId: emp.NationalId,
    address: emp.Address,
    phone: emp.Phone,
    email: emp.Email,
    maritalStatus: emp.MaritalStatus,
    status: emp.Status,
    createdBy: emp.CreatedBy,
    createdOn: emp.CreatedOn,
    modifiedBy: emp.ModifiedBy,
    modifiedOn: emp.ModifiedOn,
  };
};
