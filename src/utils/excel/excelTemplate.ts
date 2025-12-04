import ExcelJS from 'exceljs';
import { ExcelColumnConfig } from '../../types/request/userExcel';
import { addStyledSheetToWorkbook } from './excel.utils';

export const USER_IMPORT_COLUMNS: ExcelColumnConfig[] = [
  { key: 'displayName', header: 'Tên hiển thị' },
  { key: 'username', header: 'Tên đăng nhập' },
  { key: 'phone', header: 'Số điện thoại' },
  { key: 'email', header: 'Email' }
];

export const USER_IMPORT_SAMPLE = [{
  displayName: 'Nguyễn Văn A',
  username: 'nguyenvana123',
  phone: '0912345678',
  email: 'nguyenvana@gmail.com'
}];

export const USER_IMPORT_GUIDE: Array<{ attribute: string; requirement: string }> = [
  { attribute: 'Tên hiển thị', requirement: 'Bắt buộc, chỉ chữ và khoảng trắng, 2–50 ký tự' },
  { attribute: 'Tên đăng nhập', requirement: 'Bắt buộc, chỉ chữ và số, không khoảng trắng, không kí tự đặc biệt, 2–50 ký tự' },
  { attribute: 'Số điện thoại', requirement: 'Bắt đầu bằng 0 hoặc +84, đúng 10 số (Ví dụ: 0857476020, +84857476020), đầu số hợp lệ, không có ký tự chữ cái (A-Z, a-z), không có ký tự đặc biệt,Lưu ý: Để Excel không bỏ số 0 đầu, hãy format cột thành Text hoặc thêm dấu nháy đơn trước số (ví dụ: \'0396932972, \'+8439693297)' },
  { attribute: 'Email', requirement: 'Bắt buộc, đúng định dạng email chuẩn (Ví dụ: example@gmail.com)' }
];

// Template for import discount
export const DISCOUNT_IMPORT_COLUMNS: ExcelColumnConfig[] = [
  { key: 'name', header: 'Tên chiết khấu' },
  { key: 'productCode', header: 'Mã sản phẩm' },
  { key: 'description', header: 'Mô tả' },
  { key: 'discountValue', header: 'Chiết khấu' },
  { key: 'discountType', header: 'Loại chiết khấu' },
  { key: 'minQuantity', header: 'Số lượng tối thiểu' },
  { key: 'note', header: 'Ghi chú' },
  { key: 'validFrom', header: 'Ngày bắt đầu' },
  { key: 'validTo', header: 'Ngày kết thúc' },
];

export const DISCOUNT_IMPORT_SAMPLE = [{
  name: 'Chiết khấu mùa hè cho sầu riêng',
  productCode: 'SR001',
  description: 'Chiết khấu đặc biệt cho sầu riêng mùa hè',
  discountValue: 15,
  discountType: 'PERCENTAGE',
  minQuantity: 5,
  note: 'Áp dụng cho đơn hàng từ 5kg trở lên',
  validFrom: '2025-06-01',
  validTo: '2025-08-31',
}, {
  name: 'Giảm giá xoài cát Hòa Lộc',
  productCode: 'XL002',
  description: 'Chiết khấu cho xoài cát Hòa Lộc xuất khẩu',
  discountValue: 50000,
  discountType: 'FIXED_AMOUNT',
  minQuantity: 10,
  note: 'Giảm 50,000 VNĐ cho đơn hàng từ 10kg',
  validFrom: '2025-03-01',
  validTo: '2025-05-31',
}, {
  name: 'Khuyến mãi thanh long đỏ',
  productCode: 'TL003',
  description: 'Chiết khấu cho thanh long đỏ xuất khẩu',
  discountValue: 20,
  discountType: 'PERCENTAGE',
  minQuantity: 20,
  note: 'Áp dụng cho đơn hàng từ 20kg trở lên',
  validFrom: '2025-01-01',
  validTo: '2025-12-31',
}, {
  name: 'Chiết khấu thường xuyên cho dừa',
  productCode: 'DUA001',
  description: 'Chiết khấu thường xuyên cho dừa tươi',
  discountValue: 10,
  discountType: 'PERCENTAGE',
  minQuantity: 50,
  note: 'Áp dụng cho đơn hàng từ 50kg trở lên, không có thời hạn kết thúc',
  validFrom: '2025-01-01',
  validTo: '',
}];

export const DISCOUNT_IMPORT_GUIDE: Array<{ attribute: string; requirement: string }> = [   
  { attribute: 'Tên chiết khấu', requirement: 'Bắt buộc, tên chương trình khuyến mãi (Ví dụ: Chiết khấu mùa hè cho sầu riêng)' },
  { attribute: 'Mã sản phẩm', requirement: 'Bắt buộc, mã sản phẩm trái cây (Ví dụ: SR001, XL002, TL003)' },
  { attribute: 'Mô tả', requirement: 'Bắt buộc, mô tả chi tiết chương trình khuyến mãi' },
  { attribute: 'Chiết khấu', requirement: 'Bắt buộc, số phần trăm (0-50) hoặc số tiền cố định > 0 (VNĐ)' },
  { attribute: 'Loại chiết khấu', requirement: 'Bắt buộc, PERCENTAGE (phần trăm) hoặc FIXED_AMOUNT (số tiền cố định)' },
  { attribute: 'Số lượng tối thiểu', requirement: 'Bắt buộc, số kg tối thiểu để áp dụng chiết khấu (Ví dụ: 5, 10, 20)' },
  { attribute: 'Ghi chú', requirement: 'Không bắt buộc, ghi chú thêm về điều kiện áp dụng' },
  { attribute: 'Ngày bắt đầu', requirement: 'Bắt buộc, ngày bắt đầu áp dụng (Ví dụ: 2025-06-01)' },
  { attribute: 'Ngày kết thúc', requirement: 'Không bắt buộc, ngày kết thúc áp dụng (Ví dụ: 2025-08-31). Để trống nếu không có thời hạn kết thúc' },
];

// Template for import product (all-in-one)
export const PRODUCT_IMPORT_COLUMNS: ExcelColumnConfig[] = [
  { key: 'productCode', header: 'Mã sản phẩm' },
  { key: 'productType', header: 'Loại sản phẩm' },
  { key: 'name', header: 'Tên sản phẩm' },
  { key: 'description', header: 'Mô tả' },
  { key: 'sku', header: 'SKU' },
  { key: 'barcode', header: 'Barcode' },
  { key: 'uom', header: 'Đơn vị tính' },
  { key: 'categoryIds', header: 'Danh mục (Id cách nhau bằng dấu ,)' },
  { key: 'childrenIds', header: 'Sản phẩm con (Id cách nhau bằng dấu ,)' },
  { key: 'childrenQuantities', header: 'Số lượng sản phẩm con (cách nhau bằng dấu ,)' },
  { key: 'thumbnailUrl', header: 'Ảnh đại diện' },
  { key: 'imageUrls', header: 'Ảnh khác (cách nhau bằng ;)' },
  { key: 'note', header: 'Ghi chú sản phẩm' },
  { key: 'status', header: 'Trạng thái sản phẩm' },
  { key: 'prices', header: 'Giá cả (JSON)' },
  { key: 'variants', header: 'Biến thể (JSON)' },
];

export const PRODUCT_IMPORT_SAMPLE = [{
  productCode: 'PRD-0001',
  productType: 'PRODUCT',
  name: 'Sản phẩm mẫu A',
  description: 'Mô tả sản phẩm A',
  sku: 'SKU-PRD1',
  barcode: '8938505970012',
  uom: 'PCS',
  categoryIds: '43',
  childrenIds: '',
  childrenQuantities: '',
  thumbnailUrl: 'https://phf-minio.hiaivn.store/images/Product/22321045700609/1.jpg',
  imageUrls: 'https://phf-minio.hiaivn.store/images/Product/22321045700609/2.jpg;https://phf-minio.hiaivn.store/images/Product/22321045700609/3.jpg;https://phf-minio.hiaivn.store/images/Product/22321045700609/4.jpg',
  note: 'Ghi chú sản phẩm A',
  status: 'ACT',
  prices: '[{"appliedOn":"2025-01-01","unitPriceBT":100000,"taxAmt":10000,"taxRate":10,"unitPriceAT":110000,"currency":"VND","applyFor":"GrabMart","note":"Giá GrabMart","status":"ACT"},{"appliedOn":"2025-01-01","unitPriceBT":120000,"taxAmt":12000,"taxRate":10,"unitPriceAT":132000,"currency":"VND","applyFor":"ShopeeMart","note":"Giá ShopeeMart","status":"ACT"},{"appliedOn":"2025-01-01","unitPriceBT":105000,"taxAmt":10500,"taxRate":10,"unitPriceAT":115500,"currency":"VND","applyFor":"Offline","note":"Giá Offline","status":"ACT"}]',
  variants: '[{"attribute":"COLOR","value":"Đỏ","note":"Màu đỏ","status":"ACT"},{"attribute":"NUTRITION","value":"Vitamin C","note":"Hàm lượng cao","status":"ACT"},{"attribute":"BRAND","value":"PHF","note":"Thương hiệu","status":"ACT"}]'
}, {
  productCode: 'PRD-0002',
  productType: 'COMBO',
  name: 'Combo mẫu B',
  description: 'Mô tả combo B',
  sku: 'SKU-COMBO1',
  barcode: '8938505970013',
  uom: 'KG',
  categoryIds: '56',
  childrenIds: '16657091133441,131649840873473',
  childrenQuantities: '2,1',
  thumbnailUrl: 'https://phf-minio.hiaivn.store/images/Product/22321045700609/1.jpg',
  imageUrls: 'https://phf-minio.hiaivn.store/images/Product/22321045700609/2.jpg;https://phf-minio.hiaivn.store/images/Product/22321045700609/3.jpg;https://phf-minio.hiaivn.store/images/Product/22321045700609/4.jpg',
  note: 'Ghi chú combo B',
  status: 'ACT',
  prices: '[{"appliedOn":"2025-01-01","unitPriceBT":200000,"taxAmt":20000,"taxRate":10,"unitPriceAT":220000,"currency":"VND","applyFor":"GrabMart","note":"Giá GrabMart","status":"ACT"},{"appliedOn":"2025-01-01","unitPriceBT":210000,"taxAmt":21000,"taxRate":10,"unitPriceAT":231000,"currency":"VND","applyFor":"ShopeeMart","note":"Giá ShopeeMart","status":"ACT"},{"appliedOn":"2025-01-01","unitPriceBT":195000,"taxAmt":19500,"taxRate":10,"unitPriceAT":214500,"currency":"VND","applyFor":"Offline","note":"Giá Offline","status":"ACT"}]',
  variants: '[{"attribute":"COLOR","value":"Đỏ","note":"Màu đỏ","status":"ACT"},{"attribute":"NUTRITION","value":"Chất xơ","note":"Dồi dào","status":"ACT"},{"attribute":"BRAND","value":"PHF","note":"Thương hiệu","status":"ACT"}]'
}];

export const PRODUCT_IMPORT_GUIDE: Array<{ attribute: string; requirement: string }> = [
  // Product fields
  { attribute: 'Mã sản phẩm', requirement: 'Bắt buộc, mã định danh sản phẩm (Ví dụ: PRD-0001)' },
  { attribute: 'Loại sản phẩm', requirement: 'Bắt buộc, PRODUCT hoặc COMBO' },
  { attribute: 'Tên sản phẩm', requirement: 'Bắt buộc, tên sản phẩm' },
  { attribute: 'Mô tả', requirement: 'Không bắt buộc, mô tả chi tiết sản phẩm' },
  { attribute: 'SKU', requirement: 'Không bắt buộc, mã SKU sản phẩm' },
  { attribute: 'Barcode', requirement: 'Không bắt buộc, mã vạch sản phẩm' },
  { attribute: 'Đơn vị tính', requirement: 'Bắt buộc, đơn vị tính (Ví dụ: PCS, KG, G)' },
  { attribute: 'Danh mục (Id cách nhau bằng dấu ,)', requirement: 'Bắt buộc, ID danh mục cách nhau bằng dấu phẩy (Ví dụ: 43,56)' },
  { attribute: 'Sản phẩm con (Id cách nhau bằng dấu ,)', requirement: 'Không bắt buộc, ID sản phẩm con cho COMBO' },
  { attribute: 'Số lượng sản phẩm con (cách nhau bằng dấu ,)', requirement: 'Không bắt buộc, số lượng tương ứng với sản phẩm con' },
  { attribute: 'Ảnh đại diện', requirement: 'Không bắt buộc, URL ảnh đại diện' },
  { attribute: 'Ảnh khác (cách nhau bằng ;)', requirement: 'Không bắt buộc, URL ảnh phụ cách nhau bằng dấu chấm phẩy' },
  { attribute: 'Ghi chú sản phẩm', requirement: 'Không bắt buộc, ghi chú thêm về sản phẩm' },
  { attribute: 'Trạng thái sản phẩm', requirement: 'Không bắt buộc, ACT (hoạt động) hoặc INA (ngừng hoạt động)' },
  { attribute: 'Giá cả (JSON)', requirement: 'Không bắt buộc, mảng JSON gồm nhiều giá. Ví dụ: [{"appliedOn":"2025-01-01","unitPriceBT":100000,"taxAmt":10000,"taxRate":10,"unitPriceAT":110000,"currency":"VND","applyFor":"GrabMart","note":"Giá GrabMart","status":"ACT"},{"appliedOn":"2025-01-01","unitPriceBT":120000,"taxAmt":12000,"taxRate":10,"unitPriceAT":132000,"currency":"VND","applyFor":"ShopeeMart","note":"Giá ShopeeMart","status":"ACT"}]' },
  { attribute: 'Biến thể (JSON)', requirement: 'Không bắt buộc, mảng JSON gồm nhiều thuộc tính. Ví dụ: [{"attribute":"COLOR","value":"Đỏ","note":"Màu đỏ","status":"ACT"},{"attribute":"NUTRITION","value":"Vitamin C","note":"Hàm lượng cao","status":"ACT"},{"attribute":"BRAND","value":"PHF","note":"Thương hiệu","status":"ACT"}]' }
];

export class ExcelTemplate {
  /**
   * Generic template generation function
   * Can be used for any entity with custom configuration
   */
  static async generateImportTemplate(
    columns: ExcelColumnConfig[],
    sampleData: any[],
    guideData?: Array<{ attribute: string; requirement: string }>,
    sheetName: string = 'Data mẫu',
    guideSheetName: string = 'Hướng dẫn nhập'
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();

    // Data example sheet
    await addStyledSheetToWorkbook(workbook, sampleData, columns, sheetName);

    // Guide sheet (optional)
    if (guideData && guideData.length > 0) {
      const guideColumns: ExcelColumnConfig[] = [
        { key: 'attribute', header: 'Thuộc tính', width: 20 },
        { key: 'requirement', header: 'Yêu cầu chính', width: 60 }
      ];

      await addStyledSheetToWorkbook(workbook, guideData, guideColumns, guideSheetName, 'FF388E3C');

      // Override alignment for guide sheet data rows
      const guideSheet = workbook.getWorksheet(guideSheetName);
      if (guideSheet) {
        guideSheet.eachRow((row, rowNumber) => {
          if (rowNumber > 1) {
            row.eachCell(cell => {
              cell.alignment = { vertical: 'middle', horizontal: 'left' };
            });
          }
        });
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as Buffer;
  }
}
