import { UserImportRow, UserImportViRow } from '../../types/request/userExcel';
import { UserExportRow } from '../../types/response/userExcel';
import { User } from '../../types/response/user';
import { DiscountImportRow, DiscountImportViRow } from '../../types/request/discountExcel';
import { ProductImportRow, ProductImportViRow } from '../../types/request/productExcel';
import { DiscountExportRow } from '../../types/response/discountExcel';
import { Discount } from '../../types/response/discount';
import dayjs from 'dayjs';

// Map camelCase to PascalCase for sortBy and searchBy
export const COLUMN_DB_MAP: Record<string, string> = {
  id: "Id",
  userName: "UserName",
  displayName: "DisplayName",
  phone: "Phone",
  email: "Email",
  isEmailConfirmed: "IsEmailConfirmed",
  isPhoneConfirmed: "IsPhoneConfirmed",
  status: "Status",
  createdOn: "CreatedOn",
  createdBy: "CreatedBy",
  modifiedOn: "ModifiedOn",
  modifiedBy: "ModifiedBy"
};

// User-specific column mappings
export const USER_COLUMN_HEADER_VI: Record<string, string> = {
  id: "Mã người dùng",
  userName: "Tên đăng nhập",
  displayName: "Tên hiển thị",
  phone: "Số điện thoại",
  email: "Email",
  isEmailConfirmed: "Đã xác thực email",
  isPhoneConfirmed: "Đã xác thực SĐT",
  roleName: "Vai trò",
  status: "Trạng thái",
  createdOn: "Ngày tạo",
  createdBy: "Người tạo",
  modifiedOn: "Ngày sửa",
  modifiedBy: "Người sửa"
};

const USER_STATUS_VI: Record<string, string> = {
  ACT: "Đang hoạt động",
  INA: "Ngừng hoạt động",
  ACTG: "Chờ kích hoạt",
  PND: "Chờ xác nhận",
  BAN: "Bị cấm",
  DEL: "Đã bị thu hồi",
  EXP: "Hết hiệu lực ",
  REV: "Đã hủy"
};

const USER_CONFIRM_VI: Record<string, string> = {
  true: "Đã xác thực",
  false: "Chưa xác thực"
};

/**
 * Map discount import row from Vietnamese to English
 */
export const DISCOUNT_COLUMN_HEADER_VI: Record<string, string> = {
  id: "Mã chiết khấu",
  name: "Tên chiết khấu",
  productCode: "Mã sản phẩm",
  productId: "Tên sản phẩm",
  description: "Mô tả",
  discountValue: "Chiết khấu",
  discountType: "Loại chiết khấu",
  minQuantity: "Số lượng tối thiểu",
  note: "Ghi chú",
  validFrom: "Ngày bắt đầu",
  validTo: "Ngày kết thúc",
  status: "Trạng thái",
  createdBy: "Người tạo",
  modifiedOn: "Ngày sửa",
  modifiedBy: "Người sửa",
  usageCount: "Số lần sử dụng"
};

const DISCOUNT_TYPE_VI: Record<string, string> = {
  PERCENTAGE: "Chiết khấu theo phần trăm",
  FIXED_AMOUNT: "Chiết khấu theo số tiền"
};

const DISCOUNT_STATUS_VI: Record<string, string> = {
  ACT: "Đang hoạt động",    
  INA: "Tạm ngưng",
  PND: "Chờ áp dụng",
  EXP: "Hết hạn",
}

export class ExcelMapper {
  /**
   * Map user import row from Vietnamese to English
   */
  static mapUserImportFromVi(row: UserImportViRow): UserImportRow {
    return {
      userName: (row['Tên đăng nhập'] ?? ''),
      displayName: (row['Tên hiển thị'] ?? ''),
      email: (row['Email'] ?? ''),
      phone: String(row['Số điện thoại'] ?? '')
    };
  }

  /**
   * Map user export row to Vietnamese for display
   */
  static mapUserExportToVi(row: Partial<UserExportRow>): Record<string, string | boolean | Date | undefined | null> {
    const result: Record<string, string | boolean | Date | undefined | null> = { ...row };
    
    if (row.status) {
      result.status = USER_STATUS_VI[row.status] || row.status;
    }
    if (row.isEmailConfirmed !== undefined) {
      result.isEmailConfirmed = USER_CONFIRM_VI[String(row.isEmailConfirmed)] || row.isEmailConfirmed;
    }
    if (row.isPhoneConfirmed !== undefined) {
      result.isPhoneConfirmed = USER_CONFIRM_VI[String(row.isPhoneConfirmed)] || row.isPhoneConfirmed;
    }
    
    return result;
  }

  /**
   * Map User directly to UserExportRow for specific columns
   */
  static mapUserToExportRow(user: User, columns: string[]): Partial<UserExportRow> {
    const keyMap: Partial<Record<keyof User, keyof UserExportRow>> = {
      id: 'id',
      userName: 'userName',
      email: 'email',
      displayName: 'displayName',
      phone: 'phone',
      isEmailConfirmed: 'isEmailConfirmed',
      isPhoneConfirmed: 'isPhoneConfirmed',
      roleName: 'roleName',
      status: 'status',
      createdOn: 'createdOn',
      createdBy: 'createdBy',
      modifiedOn: 'modifiedOn',
      modifiedBy: 'modifiedBy'
    };
    
    const mapped: Partial<UserExportRow> = {};
    columns.forEach(col => {
      const userKey = Object.entries(keyMap).find(([_, exportKey]) => exportKey === col)?.[0] as keyof User;
      if (userKey && user[userKey] !== undefined) {
        (mapped as any)[col] = user[userKey];
      }
    });
    
    return mapped;
  }

  /**
   * Get user column headers for export
   */
  static getUserColumnHeaders(): Record<string, string> {
    return USER_COLUMN_HEADER_VI;
  }

  /**
   * Map discount import row from Vietnamese to English
   */
  static mapDiscountImportFromVi(row: DiscountImportViRow): DiscountImportRow {
    return {
      id: (row['Mã chiết khấu'] ?? ''),
      name: (row['Tên chiết khấu'] ?? ''),
      productCode: (row['Mã sản phẩm'] ?? ''),
      description: (row['Mô tả'] ?? ''),
      discountValue: Number(row['Chiết khấu'] ?? ''),
      discountType: (row['Loại chiết khấu'] ?? ''),
      minQuantity: Number(row['Số lượng tối thiểu'] ?? ''),
      note: (row['Ghi chú'] ?? ''),
      validFrom: (row['Ngày bắt đầu'] ?? ''),
      validTo: (row['Ngày kết thúc'] ?? '') || undefined,
      createdBy: (row['Người tạo'] ?? '')
    };
  }

  /**
   * Map discount export row to Vietnamese for display
   */
  static mapDiscountExportToVi(row: Partial<DiscountExportRow>): Record<string, string | boolean | Date | number | undefined | null> {
    const result: Record<string, string | boolean | Date | number | undefined | null> = { ...row };
    if (row.discountType) {
      result.discountType = DISCOUNT_TYPE_VI[row.discountType] || row.discountType;
    }
    if (row.status) {
      result.status = DISCOUNT_STATUS_VI[row.status] || row.status;
    }
    return result;
  }

  /**
   * Map User directly to UserExportRow for specific columns
   */
  static mapDiscountToExportRow(discount: Discount, columns: string[]): Partial<DiscountExportRow> {
    const keyMap: Partial<Record<keyof Discount, keyof DiscountExportRow>> = {
      id: 'id',
      name: 'name',
      product: 'productId',
      discountValue: 'discountValue',
      description: 'description',
      discountType: 'discountType',
      minQuantity: 'minQuantity',
      note: 'note',
      status: 'status',
      validFrom: 'validFrom',
      validTo: 'validTo',
      createdOn: 'createdOn',
      createdBy: 'createdBy',
      modifiedOn: 'modifiedOn',
      modifiedBy: 'modifiedBy',
      usageCount: 'usageCount'
    };
    
    const mapped: Partial<DiscountExportRow> = {};
     columns.forEach(col => {
       if (col === 'productId') {
         mapped.productId = discount.product?.name || '';
       } else if (col === 'productCode') {
         mapped.productCode = discount.product?.productCode || '';
        } else {
           const discountKey = Object.entries(keyMap).find(([_, exportKey]) => exportKey === col)?.[0] as keyof Discount;
           if (discountKey && discount[discountKey] !== undefined) {
             if (col === 'validFrom' || col === 'validTo' || col === 'createdOn' || col === 'modifiedOn') {
               const dateValue = discount[discountKey] as Date;
                (mapped as any)[col] = dayjs(dateValue).format('DD/MM/YYYY');
             } else {
               (mapped as any)[col] = discount[discountKey];
             }
           }
         }
     });
    
    return mapped;
  }

  /**
   * Get discount column headers for export
   */
  static getDiscountColumnHeaders(): Record<string, string> {
    return DISCOUNT_COLUMN_HEADER_VI;
  }

  /**
   * Product: headers and mapping
   */
  static get PRODUCT_COLUMN_HEADER_VI(): Record<string, string> {
    return {
      id: "Mã sản phẩm",
      productCode: "Mã sản phẩm",
      productType: "Loại sản phẩm",
      name: "Tên sản phẩm",
      description: "Mô tả",
      sku: "SKU",
      barcode: "Barcode",
      uom: "Đơn vị tính",
      categoryIds: "Danh mục (Id cách nhau bằng dấu ,)",
      childrenIds: "Sản phẩm con (Id cách nhau bằng dấu ,)",
      childrenQuantities: "Số lượng sản phẩm con (cách nhau bằng dấu ,)",
      thumbnailUrl: "Ảnh đại diện",
      imageUrls: "Ảnh khác (cách nhau bằng ;)",
      note: "Ghi chú sản phẩm",
      status: "Trạng thái sản phẩm",
      createdOn: "Ngày tạo",
      createdBy: "Người tạo",
      modifiedOn: "Ngày sửa",
      modifiedBy: "Người sửa",
      prices: "Giá cả (JSON)",
      variants: "Biến thể (JSON)",
    } as any;
  }

  static getProductColumnHeaders(): Record<string, string> {
    return this.PRODUCT_COLUMN_HEADER_VI;
  }

  static mapProductImportFromVi(row: ProductImportViRow): ProductImportRow {
    const h = this.PRODUCT_COLUMN_HEADER_VI;
    return {
      id: String(row[h.id] ?? row["Mã sản phẩm"] ?? '').trim() || undefined,
      productCode: String(row[h.productCode] ?? '').trim() || undefined,
      productType: String(row[h.productType] ?? '').trim() || undefined,
      name: String(row[h.name] ?? '').trim() || undefined,
      description: String(row[h.description] ?? '').trim() || undefined,
      sku: String(row[h.sku] ?? '').trim() || undefined,
      barcode: String(row[h.barcode] ?? '').trim() || undefined,
      uom: String(row[h.uom] ?? '').trim() || undefined,
      categoryIds: String(row[h.categoryIds] ?? '').trim() || undefined,
      childrenIds: String(row[h.childrenIds] ?? '').trim() || undefined,
      childrenQuantities: String(row[h.childrenQuantities] ?? '').trim() || undefined,
      thumbnailUrl: String(row[h.thumbnailUrl] ?? '').trim() || undefined,
      imageUrls: String(row[h.imageUrls] ?? '').trim() || undefined,
      note: String(row[h.note] ?? '').trim() || undefined,
      status: String(row[h.status] ?? '').trim() || undefined,

      // JSON columns
      prices: String(row[h.prices] ?? row['Giá cả (JSON)'] ?? '').trim() || undefined,
      variants: String(row[h.variants] ?? row['Biến thể (JSON)'] ?? '').trim() || undefined,
    };
  }
} 