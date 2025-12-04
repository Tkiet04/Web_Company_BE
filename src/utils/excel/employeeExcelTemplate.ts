export const EMPLOYEE_IMPORT_GUIDE = [
  "HƯỚNG DẪN IMPORT NHÂN VIÊN",
  "",
  "1. CÁC CỘT BẮT BUỘC:",
  "   - Mã số nhân viên: Mã nhân viên duy nhất (tối đa 20 ký tự)",
  "   - Tên: Tên của nhân viên (tối đa 100 ký tự)",
  "   - Họ: Họ của nhân viên (tối đa 100 ký tự)",
  "",
  "2. CÁC CỘT TÙY CHỌN:",
  "   - Mã người dùng: ID người dùng liên kết",
  "   - Tên đăng nhập: Tên đăng nhập (tối đa 100 ký tự)",
  "   - Ngày sinh: Định dạng DD/MM/YYYY hoặc YYYY-MM-DD",
  "   - Giới tính: Nam, Nữ, Khác",
  "   - CMND/CCCD: Số CMND/CCCD (tối đa 20 ký tự)",
  "   - Địa chỉ: Địa chỉ nhà (tối đa 500 ký tự)",
  "   - Số điện thoại: Số điện thoại (tối đa 20 ký tự)",
  "   - Email: Địa chỉ email (tối đa 100 ký tự)",
  "   - Tình trạng hôn nhân: Độc thân, Đã kết hôn, Đã ly hôn, Góa",
  "",
  "3. LƯU Ý:",
  "   - Mã số nhân viên không được trùng lặp",
  "   - Email, số điện thoại, CMND/CCCD không được trùng lặp nếu có",
  "   - Định dạng ngày sinh: DD/MM/YYYY hoặc YYYY-MM-DD",
  "   - File tối đa 1000 dòng",
  "   - Chỉ hỗ trợ file .xlsx",
  "",
  "4. QUY ĐỊNH:",
  "   - Không sửa đổi tên cột",
  "   - Không để trống các cột bắt buộc",
  "   - Đảm bảo định dạng dữ liệu đúng quy định"
];

export const EMPLOYEE_IMPORT_COLUMNS = [
  "Mã số nhân viên",
  "Tên",
  "Họ",
  "Mã người dùng",
  "Tên đăng nhập",
  "Ngày sinh",
  "Giới tính",
  "CMND/CCCD",
  "Địa chỉ",
  "Số điện thoại",
  "Email",
  "Tình trạng hôn nhân"
];

export const EMPLOYEE_IMPORT_SAMPLE = [
  {
    "Mã số nhân viên": "EMP001",
    "Tên": "Nguyen",
    "Họ": "Van A",
    "Mã người dùng": "",
    "Tên đăng nhập": "nguyenvana",
    "Ngày sinh": "01/01/1990",
    "Giới tính": "Nam",
    "CMND/CCCD": "123456789012",
    "Địa chỉ": "123 Đường ABC, Quận 1, TP.HCM",
    "Số điện thoại": "+84901234567",
    "Email": "nguyenvana@company.com",
    "Tình trạng hôn nhân": "Độc thân"
  },
  {
    "Mã số nhân viên": "EMP002",
    "Tên": "Tran",
    "Họ": "Thi B",
    "Mã người dùng": "",
    "Tên đăng nhập": "tranthib",
    "Ngày sinh": "15/06/1985",
    "Giới tính": "Nữ",
    "CMND/CCCD": "987654321098",
    "Địa chỉ": "456 Đường XYZ, Quận 2, TP.HCM",
    "Số điện thoại": "+84987654321",
    "Email": "tranthib@company.com",
    "Tình trạng hôn nhân": "Đã kết hôn"
  }
];

export interface EmployeeExcelTemplate {
  guide: string[];
  columns: string[];
  sample: Record<string, any>[];
}

export const EMPLOYEE_EXCEL_TEMPLATE: EmployeeExcelTemplate = {
  guide: EMPLOYEE_IMPORT_GUIDE,
  columns: EMPLOYEE_IMPORT_COLUMNS,
  sample: EMPLOYEE_IMPORT_SAMPLE
};
