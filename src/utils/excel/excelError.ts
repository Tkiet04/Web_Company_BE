const ERROR_MESSAGES = {
  // DB errors
  USERNAME_EXISTS: "Tên đăng nhập đã tồn tại",
  EMAIL_EXISTS: "Email đã tồn tại", 
  PHONE_EXISTS: "Số điện thoại đã tồn tại",
  
  // Excel errors
  USERNAME_EXISTS_IN_EXCEL: "Tên đăng nhập bị trùng trong file Excel",
  EMAIL_EXISTS_IN_EXCEL: "Email bị trùng lặp trong file Excel",
  PHONE_EXISTS_IN_EXCEL: "Số điện thoại bị trùng trong file Excel",
  
  // Other errors
  UNKNOWN_ERROR: "Lỗi tạo người dùng"
} as const;

export function getExcelErrorMessage(errorCode?: string): string {
  if (!errorCode) return ERROR_MESSAGES.UNKNOWN_ERROR;
  
  if (errorCode.startsWith('MULTIPLE_EXCEL_ERRORS:')) {
    const errors = errorCode.replace('MULTIPLE_EXCEL_ERRORS:', '').split(',');
    const errorMessages = errors.map(code => 
      ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || "Lỗi trùng lặp trong file Excel"
    );
    return errorMessages.join(', ');
  }
  
  if (errorCode.startsWith('MULTIPLE_DB_ERRORS:')) {
    const errors = errorCode.replace('MULTIPLE_DB_ERRORS:', '').split(',');
    const errorMessages = errors.map(code => 
      ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || "Lỗi trùng lặp trong cơ sở dữ liệu"
    );
    return errorMessages.join(', ');
  }
  
  return ERROR_MESSAGES[errorCode as keyof typeof ERROR_MESSAGES] || ERROR_MESSAGES.UNKNOWN_ERROR;
}
