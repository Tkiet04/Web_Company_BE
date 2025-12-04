export interface CreateEmployeeRequest {
  userId?: string;
  userName?: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string; // ISO date string
  gender?: string;
  nationalId?: string;
  address?: string;
  phone?: string;
  email?: string;
  maritalStatus?: string;
}

export interface UpdateEmployeeRequest {
  userId?: string;
  userName?: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string; // ISO date string
  gender?: string;
  nationalId?: string;
  address?: string;
  phone?: string;
  email?: string;
  maritalStatus?: string;
  status?: string;
}
