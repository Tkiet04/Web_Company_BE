import { 
  EmployeeImportRow, 
  EmployeeImportViRow 
} from '../../types/request/employeeExcel';
import { EmployeeExportRow } from '../../types/response/employeeExcel';
import { Employee } from '../../types/response/employee';
import {
  EMPLOYEE_COLUMN_HEADER_VI,
  EMPLOYEE_STATUS_VI,
  EMPLOYEE_GENDER_VI,
  EMPLOYEE_MARITAL_STATUS_VI
} from '../../constant/employeeExcel.constant';

export class EmployeeExcelMapper {
  // Convert Employee data to Excel export row (Vietnamese headers)
  static toExportRow(employee: Employee): EmployeeExportRow {
    return {
      "Mã nhân viên": employee.id,
      "Mã người dùng": employee.userId,
      "Tên đăng nhập": employee.userName,
      "Mã số nhân viên": employee.employeeCode,
      "Tên": employee.firstName,
      "Họ": employee.lastName,
      "Họ và tên": employee.fullName,
      "Ngày sinh": employee.dateOfBirth ? new Date(employee.dateOfBirth).toLocaleDateString('vi-VN') : null,
      "Giới tính": employee.gender ? EMPLOYEE_GENDER_VI[employee.gender] || employee.gender : null,
      "CMND/CCCD": employee.nationalId,
      "Địa chỉ": employee.address,
      "Số điện thoại": employee.phone,
      "Email": employee.email,
      "Tình trạng hôn nhân": employee.maritalStatus ? EMPLOYEE_MARITAL_STATUS_VI[employee.maritalStatus] || employee.maritalStatus : null,
      "Trạng thái": EMPLOYEE_STATUS_VI[employee.status] || employee.status,
      "Ngày tạo": new Date(employee.createdOn).toLocaleDateString('vi-VN'),
      "Người tạo": employee.createdBy,
      "Ngày sửa": employee.modifiedOn ? new Date(employee.modifiedOn).toLocaleDateString('vi-VN') : null,
      "Người sửa": employee.modifiedBy
    };
  }

  // Convert Vietnamese import row to English field names
  static fromVietnameseRow(viRow: EmployeeImportViRow): EmployeeImportRow {
    return {
      employeeCode: viRow["Mã số nhân viên"]?.toString().trim() || '',
      firstName: viRow["Tên"]?.toString().trim() || '',
      lastName: viRow["Họ"]?.toString().trim() || '',
      userId: viRow["Mã người dùng"]?.toString().trim() || undefined,
      userName: viRow["Tên đăng nhập"]?.toString().trim() || undefined,
      dateOfBirth: viRow["Ngày sinh"]?.toString().trim() || undefined,
      gender: this.mapVietnameseGender(viRow["Giới tính"]?.toString().trim()),
      nationalId: viRow["CMND/CCCD"]?.toString().trim() || undefined,
      address: viRow["Địa chỉ"]?.toString().trim() || undefined,
      phone: viRow["Số điện thoại"]?.toString().trim() || undefined,
      email: viRow["Email"]?.toString().trim() || undefined,
      maritalStatus: this.mapVietnameseMaritalStatus(viRow["Tình trạng hôn nhân"]?.toString().trim())
    };
  }

  // Map Vietnamese gender to English
  private static mapVietnameseGender(vietnamese?: string): string | undefined {
    if (!vietnamese) return undefined;
    
    const genderMap: Record<string, string> = {
      "Nam": "Male",
      "Nữ": "Female", 
      "Khác": "Other",
      "Male": "Male",
      "Female": "Female",
      "Other": "Other"
    };
    
    return genderMap[vietnamese] || undefined;
  }

  // Map Vietnamese marital status to English code
  private static mapVietnameseMaritalStatus(vietnamese?: string): string | undefined {
    if (!vietnamese) return undefined;
    
    const maritalStatusMap: Record<string, string> = {
      "Độc thân": "S",
      "Đã kết hôn": "M",
      "Đã ly hôn": "D",
      "Góa": "W",
      "S": "S",
      "M": "M", 
      "D": "D",
      "W": "W"
    };
    
    return maritalStatusMap[vietnamese] || undefined;
  }

  // Parse date from Vietnamese format
  static parseVietnameseDate(dateStr?: string): string | undefined {
    if (!dateStr) return undefined;
    
    try {
      // Try different date formats
      const formats = [
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // DD/MM/YYYY
        /^(\d{4})-(\d{1,2})-(\d{1,2})$/, // YYYY-MM-DD
        /^(\d{1,2})-(\d{1,2})-(\d{4})$/, // DD-MM-YYYY
      ];
      
      for (const format of formats) {
        const match = dateStr.match(format);
        if (match) {
          if (format === formats[0] || format === formats[2]) {
            // DD/MM/YYYY or DD-MM-YYYY format
            const [, day, month, year] = match;
            return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          } else {
            // YYYY-MM-DD format
            const [, year, month, day] = match;
            return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
        }
      }
      
      return undefined;
    } catch (error) {
      return undefined;
    }
  }
}
