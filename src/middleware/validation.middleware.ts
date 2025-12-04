import { Request, Response, NextFunction } from "express";
import { ResponseHelper } from "../utils/response";
import { UserImportRow } from "../types/request/userExcel";
import { EmployeeImportRow } from "../types/request/employeeExcel";
import { DiscountImportRow } from "../types/request/discountExcel";
import { TWO_FACTOR_METHODS } from "../constant/2fa.constant";
import { AUTHENTICATOR_PROVIDERS } from "../constant/2fa.constant";
import { STATUS } from "../constant";
import {
  DISCOUNT_COLUMN_HEADER_VI,
  USER_COLUMN_HEADER_VI,
} from "../utils/excel/excelMapper";

// Enhanced validation schemas with better typing and validation rules
interface ValidationRule {
  type:
    | "string"
    | "email"
    | "password"
    | "phone"
    | "number"
    | "boolean"
    | "array";
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  enum?: string[];
  regex?: RegExp;
  custom?: (value: any, req?: any) => boolean | string;
}

interface SectionSchema {
  [field: string]: ValidationRule;
}

interface ValidationSchema {
  body?: SectionSchema;
  query?: SectionSchema;
  params?: SectionSchema;
}

const validationSchemas: Record<string, ValidationSchema> = {
  findAllUser: {
    query: {
      search: {
        type: "string",
        required: false,
      },
      status: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: ["Email", "DisplayName", "Phone", "CreatedOn"],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },
  // Customer validation schemas
  listCustomers: {
    query: {
      search: { type: "string", required: false },
      group: {
        type: "string",
        required: false,
        enum: ["VIP", "Khách lẻ", "Tất cả"],
      },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: ["CreatedOn", "Name", "Id", "PhoneNumber", "Email"],
      },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  createCustomer: {
    body: {
      name: { type: "string", required: true, maxLength: 255 },
      phoneNumber: {
        type: "string",
        required: true,
        maxLength: 50,
        pattern: /^\+?[\d\s\-()]{8,20}$/,
      },
      customerGroup: { type: "string", required: true },
      email: {
        type: "email",
        required: false,
        maxLength: 500,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
      address: { type: "string", required: false, maxLength: 255 },
      taxCode: { type: "string", required: false, maxLength: 100 },
      note: { type: "string", required: false },
      contactPerson: { type: "string", required: false, maxLength: 255 },
      customerType: { type: "string", required: false },
      debtLimit: { type: "number", required: false },
    },
  },
  updateCustomer: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
    body: {
      name: { type: "string", required: false, maxLength: 255 },
      phoneNumber: {
        type: "string",
        required: false,
        maxLength: 50,
        pattern: /^\+?[\d\s\-()]{8,20}$/,
      },
      customerGroup: { type: "string", required: false },
      email: {
        type: "email",
        required: false,
        maxLength: 500,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
      address: { type: "string", required: false, maxLength: 255 },
      taxCode: { type: "string", required: false, maxLength: 100 },
      note: { type: "string", required: false },
      contactPerson: { type: "string", required: false, maxLength: 255 },
      customerType: { type: "string", required: false },
      debtLimit: { type: "number", required: false },
    },
  },
  // Customer group
  createCustomerGroup: {
    body: {
      code: { type: "string", required: true, maxLength: 100 },
      displayAs: { type: "string", required: false, maxLength: 255 },
      description: { type: "string", required: false, maxLength: 500 },
    },
  },
  updateCustomerGroup: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
    body: {
      code: { type: "string", required: false, maxLength: 100 },
      displayAs: { type: "string", required: false, maxLength: 255 },
      description: { type: "string", required: false, maxLength: 500 },
    },
  },
  deleteCustomerGroup: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
  },
  // Product validation schemas
  listProducts: {
    query: {
      search: { type: "string", required: false },
      categoryId: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: { type: "string", required: false, enum: ["CreatedOn", "Name", "Id", "ProductCode", "SKU"] },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  // Product Variant validation schemas
  listProductVariants: {
    query: {
      search: { type: "string", required: false },
      productId: { type: "string", required: false, pattern: /^\d+$/ },
      status: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: { type: "string", required: false, enum: ["CreatedOn", "ModifiedOn", "Id", "Attribute", "Value"] },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  createProductVariant: {
    body: {
      productId: { type: "string", required: true, pattern: /^\d+$/ },
      attribute: { type: "string", required: false, maxLength: 100 },
      value: { type: "string", required: false, maxLength: 100 },
      note: { type: "string", required: false, maxLength: 1000 },
      status: { type: "string", required: false },
    },
  },
  updateProductVariant: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
    body: {
      productId: { type: "string", required: false, pattern: /^\d+$/ },
      attribute: { type: "string", required: false, maxLength: 100 },
      value: { type: "string", required: false, maxLength: 100 },
      note: { type: "string", required: false, maxLength: 1000 },
      status: { type: "string", required: false },
    },
  },
  listProductVariantsByProductId: {
    params: { productId: { type: "string", required: true, pattern: /^\d+$/ } },
    query: {
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: { type: "string", required: false, enum: ["CreatedOn", "ModifiedOn", "Id", "Attribute", "Value"] },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  createProduct: {
    body: {
      productCode: { type: "string", required: false, maxLength: 50 },
      productType: { type: "string", required: false, maxLength: 50 },
      categoryId: {
        type: "array",
        required: false,
        custom: (value: any) => {
          if (!value) return true;
          if (!Array.isArray(value)) return "categoryId phải là mảng";
          for (const v of value) {
            if (typeof v !== "string" || !/^\d+$/.test(v)) {
              return "Mỗi phần tử trong categoryId phải là chuỗi số";
            }
          }
          return true;
        }
      },
      childrenIds: {
        type: "array",
        required: false,
        custom: (value: any) => {
          if (value === undefined || value === null) return true;
          if (!Array.isArray(value)) return "childrenIds phải là mảng";
          for (const v of value) {
            const isNumber = typeof v === "number" && Number.isFinite(v);
            const isNumericString = typeof v === "string" && /^\d+$/.test(v);
            if (!isNumber && !isNumericString) {
              return "Mỗi phần tử trong childrenIds phải là số hoặc chuỗi số";
            }
          }
          return true;
        }
      },
      childrenQuantities: { 
        type: "array",
        required: false,
        custom: (value: any) => {
          if (value === undefined || value === null) return true;
          if (!Array.isArray(value)) return "childrenIds phải là mảng";
          for (const v of value) {
            const isNumber = typeof v === "number" && Number.isFinite(v);
            const isNumericString = typeof v === "string" && /^\d+$/.test(v);
            if (!isNumber && !isNumericString) {
              return "Mỗi phần tử trong childrenIds phải là số hoặc chuỗi số";
            }
          }
          return true;
        }
      },
      priceId: { type: "number", required: false, pattern: /^\d+$/ },
      name: { type: "string", required: true, maxLength: 255 },
      description: { type: "string", required: false },
      sku: { type: "string", required: false, maxLength: 100 },
      barcode: { type: "string", required: false, maxLength: 100 },
      uom: { type: "string", required: false, maxLength: 50 },
      note: { type: "string", required: false },
      status: { type: "string", required: false },
    },
  },
  updateProduct: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
    body: {
      productCode: { type: "string", required: false, maxLength: 50 },
      productType: { type: "string", required: false, maxLength: 50 },
      categoryId: {
        type: "array",
        required: false,
        custom: (value: any) => {
          if (!value) return true;
          if (!Array.isArray(value)) return "categoryId phải là mảng";
          for (const v of value) {
            if (typeof v !== "string" || !/^\d+$/.test(v)) {
              return "Mỗi phần tử trong categoryId phải là chuỗi số";
            }
          }
          return true;
        }
      },
      childrenIds: {
        type: "array",
        required: false,
        custom: (value: any) => {
          if (value === undefined || value === null) return true;
          if (!Array.isArray(value)) return "childrenIds phải là mảng";
          for (const v of value) {
            const isNumber = typeof v === "number" && Number.isFinite(v);
            const isNumericString = typeof v === "string" && /^\d+$/.test(v);
            if (!isNumber && !isNumericString) {
              return "Mỗi phần tử trong childrenIds phải là số hoặc chuỗi số";
            }
          }
          return true;
        }
      },
      childrenQuantities: { 
        type: "array",
        required: false,
        custom: (value: any) => {
          if (value === undefined || value === null) return true;
          if (!Array.isArray(value)) return "childrenIds phải là mảng";
          for (const v of value) {
            const isNumber = typeof v === "number" && Number.isFinite(v);
            const isNumericString = typeof v === "string" && /^\d+$/.test(v);
            if (!isNumber && !isNumericString) {
              return "Mỗi phần tử trong childrenIds phải là số hoặc chuỗi số";
            }
          }
          return true;
        }
      },
      priceId: { type: "number", required: false, pattern: /^\d+$/ },
      name: { type: "string", required: false, maxLength: 255 },
      description: { type: "string", required: false },
      sku: { type: "string", required: false, maxLength: 100 },
      barcode: { type: "string", required: false, maxLength: 100 },
      uom: { type: "string", required: false, maxLength: 50 },
      note: { type: "string", required: false },
      status: { type: "string", required: false },
    },
  },
  // Quotation
  createQuotation: {
    body: {
      customerId: { type: "string", required: true, pattern: /^\d+$/ },
      quotationDate: { type: "string", required: true },
      channel: { type: "string", required: true, enum: ["Online", "InStore"] },
      shopId: { type: "string", required: true, pattern: /^\d+$/ },
      freight: { type: "number", required: false },
      note: { type: "string", required: false },
      discountId: { type: "string", required: false },
      currency: { type: "string", required: false },
    },
  },
  createQuotationDetail: {
    body: {
      quotationId: { type: "string", required: true, pattern: /^\d+$/ },
      productId: { type: "string", required: true, pattern: /^\d+$/ },
      quantity: {
        type: "number",
        required: true,
        custom: (v: number) => (v >= 1 ? true : "Số lượng tối thiểu là 1"),
      },
      priceBT: { type: "number", required: true },
      discountType: {
        type: "string",
        required: true,
        enum: ["Voucher", "Promotion"],
      },
      discountId: { type: "string", required: true },
      taxPercent: { type: "number", required: true },
      note: { type: "string", required: false },
    },
  },
  assignFunction: {
    body: {
      "": {
        type: "array",
        required: true,
        custom: (value: any) => {
          if (!Array.isArray(value)) {
            return "Body phải là một mảng";
          }
          if (value.length === 0) {
            return "Mảng không được rỗng";
          }

          for (const [index, item] of value.entries()) {
            if (
              !item.functionId ||
              typeof item.functionId !== "string" ||
              !/^\d+$/.test(item.functionId)
            ) {
              return `Phần tử[${index}].functionId phải là chuỗi số`;
            }
            if (typeof item.create !== "boolean") {
              return `Phần tử[${index}].create phải là boolean`;
            }
            if (typeof item.read !== "boolean") {
              return `Phần tử[${index}].read phải là boolean`;
            }
            if (typeof item.update !== "boolean") {
              return `Phần tử[${index}].update phải là boolean`;
            }
            if (typeof item.delete !== "boolean") {
              return `Phần tử[${index}].delete phải là boolean`;
            }
            if (item.status !== undefined && item.status !== "ACT") {
              return `Phần tử[${index}].status phải là "ACT" nếu được cung cấp`;
            }
          }
          return true;
        },
      },
    },
  },
  createUser: {
    body: {
      userName: {
        type: "string",
        required: true,
        minLength: 2,
        maxLength: 100,
        pattern: /^[A-Za-z0-9]+$/,
        custom: (value: string) => {
          if (!/^[A-Za-z0-9]+$/.test(value))
            return "Tài khoản chỉ được chứa chữ và số, không khoảng trắng, không kí tự đặc biệt";
          return true;
        },
      },
      displayName: {
        type: "string",
        required: true,
        minLength: 2,
        maxLength: 200,
        pattern: /^[A-Za-zÀ-ỹ\s]+$/,
      },
      email: {
        type: "email",
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        custom: (value: string) => {
          if (value.length > 255) return "Email quá dài";
          return true;
        },
      },
      phone: {
        type: "phone",
        required: false,
        pattern: /^\+?[\d\s\-()]{8,20}$/,
        custom: (value: string) => {
          if (!/^\+?[\d\s\-()]{8,20}$/.test(value)) {
            return "Số điện thoại không hợp lệ. Vui lòng nhập đúng định dạng";
          }
          return true;
        },
      },
    },
  },

  login: {
    body: {
      email: {
        type: "email",
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
      userName: {
        type: "string",
        required: false,
        minLength: 2,
        maxLength: 50,
        pattern: /^[A-Za-z0-9]+$/,
      },
      password: { type: "string", required: true, minLength: 1 },
    },
  },
  updatePassword: {
    body: {
      currentPassword: { type: "string", required: true, minLength: 1 },
      newPassword: {
        type: "password",
        required: true,
        minLength: 8,
        maxLength: 128,
        custom: (value) => {
          const hasUpper = /[A-Z]/.test(value);
          const hasLower = /[a-z]/.test(value);
          const hasNum = /\d/.test(value);
          const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(value);
          return hasUpper && hasLower && hasNum && hasSpecial
            ? true
            : "Mật khẩu phải chứa kí tự viết hoa, thường, số và kí tự đặc biệt";
        },
      },
    },
  },
  setPasswordWithActivationToken: {
    body: {
      token: { type: "string", required: true, minLength: 1 },
      password: {
        type: "password",
        required: true,
        minLength: 8,
        maxLength: 128,
        custom: (value) => {
          const hasUpper = /[A-Z]/.test(value);
          const hasLower = /[a-z]/.test(value);
          const hasNum = /\d/.test(value);
          const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(value);
          return hasUpper && hasLower && hasNum && hasSpecial
            ? true
            : "Mật khẩu phải chứa kí tự viết hoa, thường, số và kí tự đặc biệt";
        },
      },
    },
  },
  resendActivation: {
    body: {
      email: {
        type: "email",
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
    },
  },
  updateUser: {
    body: {
      name: { type: "string", required: false, minLength: 2, maxLength: 100 },
      email: {
        type: "email",
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
      phone: {
        type: "phone",
        required: false,
        pattern: /^\+?[\d\s\-()]{8,20}$/,
        custom: (value: string) => {
          if (!/^\+?[\d\s\-()]{8,20}$/.test(value)) {
            return "Số điện thoại không hợp lệ. Vui lòng nhập đúng định dạng";
          }
          return true;
        },
      },
    },
  },
  forgotPasswordRequest: {
    body: {
      email: {
        type: "email",
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
    },
  },
  //#region Role validation schemas
  getAllRoles: {
    query: {
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      isSystemRole: { type: "boolean", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: ["Name", "CreatedOn", "Description"],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },
  createRole: {
    body: {
      name: { type: "string", required: true, minLength: 2, maxLength: 100 },
      description: { type: "string", required: true, maxLength: 500 },
      isSystemRole: { type: "boolean", required: false },
    },
  },
  updateRole: {
    params: {
      id: { type: "string", required: true },
    },
    body: {
      name: { type: "string", required: true, minLength: 2, maxLength: 100 },
      description: { type: "string", required: true, maxLength: 500 },
      isSystemRole: { type: "boolean", required: false },
    },
  },
  deleteRole: {
    params: {
      id: { type: "string", required: true },
    },
  },
  //#endregion

  //region Role Assignment validation schemas
  assignRole: {
    body: {
      roleId: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
      },
      expiresAt: {
        type: "string",
        required: false,
        custom: (value) => {
          if (!value) return true;
          const date = new Date(value);
          if (
            isNaN(date.getTime()) ||
            !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/.test(value)
          ) {
            return "expiresAt không đúng định dạng (phải thuộc chuẩn ISO 8601, ví dụ: 2025-07-16T10:30:00+07:00)";
          }
          if (date < new Date()) {
            return "Ngày hết hạn không được ở quá khứ";
          }
          return true;
        },
      },
    },
    params: {
      userId: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: any, req?: Request): boolean | string => {
          if (!/^\d+$/.test(value)) {
            return "userId phải là số";
          }
          if (req?.user?.id === value) {
            return "Không thể gán vai trò cho chính mình";
          }
          return true;
        },
      },
    },
  },

  removeRole: {
    params: {
      userId: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
      },
    },
  },

  getRole: {
    params: {
      userId: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: any): boolean | string => {
          if (!/^\d+$/.test(value)) return "userId phải là số";
          return true;
        },
      },
    },
  },

  //#endregion
  //region Function validation schemas
  createFunction: {
    body: {
      name: {
        type: "string",
        maxLength: 100,
        required: true,
      },
      code: {
        type: "string",
        required: true,
        maxLength: 100,
      },
      module: {
        type: "string",
        required: true,
      },
      category: {
        type: "string",
        required: false,
      },
      level: {
        type: "number",
        required: true,
        custom: (value) => {
          if (typeof value !== "number" || isNaN(value))
            return "Level phải là một số";
          if (value > 3 || value < 1)
            return "Level không được lớn hơn 3 và nhỏ hơn 1";
          return true;
        },
      },
      description: {
        type: "string",
        required: true,
        maxLength: 500,
      },
      pid: {
        type: "string",
        required: false,
      },
      status: {
        type: "string",
        required: false,
        enum: [STATUS.ACTIVE, STATUS.BANNED, STATUS.INACTIVE, STATUS.PENDING],
      },
    },
  },
  getAllFunctions: {
    query: {
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      isSystemRole: { type: "boolean", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: ["name", "createdOn", "description"],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },
  updateFunction: {
    params: {
      id: { type: "string", required: true },
    },
    body: {
      name: {
        type: "string",
        maxLength: 100,
        required: true,
      },
      code: {
        type: "string",
        required: true,
        maxLength: 100,
      },
      module: {
        type: "string",
        required: true,
      },
      category: {
        type: "string",
        required: false,
      },
      level: {
        type: "number",
        required: true,
        custom: (value) => {
          if (typeof value !== "number" || isNaN(value))
            return "Level phải là một số";
          if (value > 3 || value < 1)
            return "Level không được lớn hơn 3 và nhỏ hơn 1";
          return true;
        },
      },
      description: {
        type: "string",
        required: true,
        maxLength: 500,
      },
      pid: {
        type: "string",
        required: false,
      },
      status: {
        type: "string",
        required: false,
        enum: [STATUS.ACTIVE, STATUS.BANNED, STATUS.INACTIVE, STATUS.PENDING],
      },
    },
  },
  getFunction: {
    params: {
      id: { type: "string", required: true },
    },
  },
  deleteFunction: {
    params: {
      id: { type: "string", required: true },
    },
  },
  getCodesByType: {
    query: {
      type: { type: "string", required: true },
    },
  },
  createCode: {
    body: {
      Code: {
        type: "string",
        required: true,
        maxLength: 100,
        regex: /^[a-zA-Z0-9_]+$/,
      },
      CodeTypeId: {
        type: "string",
        required: true,
        regex: /^\d+$/,
      },
      Value: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 255,
      },
      ValueType: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 255,
      },
      Description: {
        type: "string",
        required: true,
        minLength: 1,
      },
      CanDelete: {
        type: "boolean",
        required: true,
      },
      CanEdit: {
        type: "boolean",
        required: true,
      },
      DisplayAs: {
        type: "string",
        required: true,
      },
      PId: {
        type: "string",
        required: false,
        regex: /^\d+$/,
      },
    },
  },
  updateCode: {
    body: {
      Code: {
        type: "string",
        required: true,
        maxLength: 100,
        regex: /^[a-zA-Z0-9_]+$/,
      },
      Value: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 255,
      },
      ValueType: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 255,
      },
      Description: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 255,
      },
      CanDelete: {
        type: "boolean",
        required: true,
      },
      CanEdit: {
        type: "boolean",
        required: true,
      },
      DisplayAs: {
        type: "string",
        required: true,
        maxLength: 255,
        minLength: 1,
      },
      PId: {
        type: "string",
        required: false,
        regex: /^\d+$/,
      },
      Sequence: {
        type: "number",
        required: false,
      },
    },
  },
  //#endregion
  //#region Excel import validation schemas
  importUserRow: {
    body: {
      userName: {
        type: "string",
        required: true,
        minLength: 2,
        maxLength: 100,
        pattern: /^[A-Za-z0-9]+$/,
        custom: (value: string) => {
          if (!/^[A-Za-z0-9]+$/.test(value))
            return "Tài khoản chỉ được chứa chữ và số, không khoảng trắng, không kí tự đặc biệt";
          return true;
        },
      },
      displayName: {
        type: "string",
        required: true,
        minLength: 2,
        maxLength: 200,
        pattern: /^[A-Za-zÀ-ỹ\s]+$/,
      },
      email: {
        type: "email",
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        custom: (value: string) => {
          if (value.length > 255) return "Email quá dài";
          return true;
        },
      },
      phone: {
        type: "phone",
        required: false,
        pattern: /^\+?[\d\s\-()]{8,20}$/,
      },
    },
  },
  //#endregion
  //#region 2FA validation schemas
  addMethod: {
    body: {
      method: {
        type: "string",
        required: true,
        enum: Object.values(TWO_FACTOR_METHODS),
      },
      provider: {
        type: "string",
        required: false,
        enum: Object.values(AUTHENTICATOR_PROVIDERS),
      },
      value: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
        custom: (value: string) => {
          if (value.length > 100) return "Value quá dài";
          return true;
        },
      },
    },
  },
  verify: {
    body: {
      method: {
        type: "string",
        required: true,
        enum: Object.values(TWO_FACTOR_METHODS),
      },
      code: {
        type: "string",
        required: true,
        minLength: 6,
        maxLength: 6,
        pattern: /^\d{6}$/,
      },
      provider: {
        type: "string",
        required: false,
        enum: Object.values(AUTHENTICATOR_PROVIDERS),
      },
      token: {
        type: "string",
        required: false,
      },
    },
  },

  sendOtpRemoveMethod: {
    body: {
      method: {
        type: "string",
        required: true,
        enum: Object.values(TWO_FACTOR_METHODS),
      },
      provider: {
        type: "string",
        required: false,
        enum: Object.values(AUTHENTICATOR_PROVIDERS),
      },
      code: {
        type: "string",
        required: false,
        minLength: 6,
        maxLength: 6,
        pattern: /^\d{6}$/,
      },
      token: {
        type: "string",
        required: false,
      },
    },
  },
  removeMethod: {
    body: {
      method: {
        type: "string",
        required: true,
        enum: Object.values(TWO_FACTOR_METHODS),
      },
      provider: {
        type: "string",
        required: false,
        enum: Object.values(AUTHENTICATOR_PROVIDERS),
      },
      code: {
        type: "string",
        required: true,
        minLength: 6,
        maxLength: 6,
        pattern: /^\d{6}$/,
      },
      token: {
        type: "string",
        required: false,
      },
    },
  },
  sendOtp: {
    body: {
      method: {
        type: "string",
        required: true,
        enum: Object.values(TWO_FACTOR_METHODS),
      },
      value: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
        custom: (value: string) => {
          if (value.length > 100) return "Value quá dài";
          return true;
        },
      },
    },
  },
  verifyLogin: {
    body: {
      method: {
        type: "string",
        required: true,
        enum: Object.values(TWO_FACTOR_METHODS),
      },
      provider: {
        type: "string",
        required: false,
        enum: Object.values(AUTHENTICATOR_PROVIDERS),
      },
      value: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
        custom: (value: string) => {
          if (value.length > 100) return "Value quá dài";
          return true;
        },
      },
      code: {
        type: "string",
        required: false,
        minLength: 6,
        maxLength: 6,
        pattern: /^\d{6}$/,
      },
      token: {
        type: "string",
        required: false,
      },
    },
  },
  //#endregion

  //#region EmployeePosition validation schemas
  createEmployeePosition: {
    body: {
      employeeId: { type: "number", required: true },
      positionId: { type: "number", required: true },
      departmentId: { type: "number", required: true },
      managerId: { type: "number", required: true },
      buddyId: { type: "number", required: false },
      contractId: { type: "number", required: false },
      startDate: { type: "string", required: true }, // ISO format
      endDate: { type: "string", required: false },
      isProbation: { type: "boolean", required: false },
      note: { type: "string", required: false },
    },
  },

  updateEmployeePosition: {
    params: {
      id: { type: "string", required: true },
    },
    body: {
      positionId: { type: "number", required: true },
      departmentId: { type: "number", required: true },
      managerId: { type: "number", required: true },
      buddyId: { type: "number", required: false },
      contractId: { type: "number", required: false },
      startDate: { type: "string", required: false },
      endDate: { type: "string", required: false },
      isProbation: { type: "boolean", required: false },
      note: { type: "string", required: false },
    },
  },

  deleteEmployeePosition: {
    params: {
      id: { type: "number", required: true },
    },
  },
  //#endregion

  //#region Device validation schemas
  addDevice: {
    body: {
      deviceId: { type: "string", required: true },
      deviceType: { type: "string", required: false },
      appName: { type: "string", required: false },
    },
  },
  getDeviceCountGroupedByUser: {
    query: {
      status: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: ["Email", "DisplayName", "Phone", "CreatedOn"],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },
  getUserDevices: {
    params: {
      username: { type: "string", required: true },
    },
    query: {
      pageNum: { type: "number", required: false },
      pageSize: { type: "number", required: false },
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      deviceType: { type: "string", required: false },
      appName: { type: "string", required: false },
      sortBy: {
        type: "string",
        required: false,
        enum: [
          "createdOn",
          "deviceType",
          "appName",
          "status",
          "lastAccessedOn",
        ],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },

  //#endregion
  //#region Session validation schemas
  revokeSession: {
    body: {
      sessionId: { type: "string", required: true },
    },
  },
  listAllDevices: {
    query: {
      search: {
        type: "string",
        required: false,
      },
      Status: {
        type: "string",
        required: false,
      },
      deviceType: {
        type: "string",
        required: false,
      },
      pageNum: {
        type: "number",
        required: true,
      },
      pageSize: {
        type: "number",
        required: true,
      },
      sortBy: {
        type: "string",
        required: false,
        enum: ["LastAccessedOn", "IpAddress", "DeviceType", "AppName"],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },
  addPosition: {
    body: {
      Code: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 20,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      Title: { type: "string", required: true, minLength: 1, maxLength: 200 },
      JobPurpose: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Skills: { type: "string", required: true, minLength: 1, maxLength: 3000 },
      JobDescription: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Responsibilities: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Requirements: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Qualifications: { type: "string", required: true, minLength: 1 },
      Kpi: { type: "string", required: true, minLength: 1, maxLength: 3000 },
      WorkingConditions: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      WorkingType: {
        type: "string",
        required: true,
        minLength: 1,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      SalaryRange: { type: "string", required: true, minLength: 1 },
      WorkLevel: {
        type: "string",
        required: true,
        minLength: 1,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      SalaryStructureId: { type: "string", required: true, minLength: 1 },
      Authority: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Benefits: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      ManagementLevel: {
        type: "string",
        required: false,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      Notes: { type: "string", required: false, maxLength: 3000 },
    },
  },
  updatePosition: {
    body: {
      Code: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 20,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      Title: { type: "string", required: true, minLength: 1, maxLength: 200 },
      JobPurpose: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Skills: { type: "string", required: true, minLength: 1, maxLength: 3000 },
      JobDescription: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Responsibilities: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Requirements: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Qualifications: { type: "string", required: true, minLength: 1 },
      Kpi: { type: "string", required: true, minLength: 1, maxLength: 3000 },
      WorkingConditions: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      WorkingType: {
        type: "string",
        required: true,
        minLength: 1,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      SalaryRange: { type: "string", required: true, minLength: 1 },
      WorkLevel: {
        type: "string",
        required: true,
        minLength: 1,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      SalaryStructureId: { type: "string", required: true, minLength: 1 },
      Authority: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      Benefits: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 3000,
      },
      ManagementLevel: {
        type: "string",
        required: false,
        regex: /^[A-Za-z][A-Za-z0-9_]*$/,
      },
      Notes: { type: "string", required: false, maxLength: 3000 },
    },
  },
  addSupplierGroup: {
    body: {
      Code: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 20,
        regex: /^[A-Za-z](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/,
      },
      DisplayAs: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
      },
      Description: {
        type: "string",
        required: false,
        maxLength: 255,
      },
    },
  },
  updateSupplierGroup: {
    body: {
      Code: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 20,
        regex: /^[A-Za-z](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/,
      },
      DisplayAs: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
      },
      Description: {
        type: "string",
        required: false,
        maxLength: 255,
      },
    },
  },

  addPromotion: {
    body: {
      Name: { type: "string", required: true, minLength: 1, maxLength: 250 },
      Description: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 500,
      },
      Conditions: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 500,
      },
      SaleChannel: { type: "string", required: true, minLength: 1 },
      PromotionType: { type: "string", required: true, minLength: 1 },
      BenefitType: { type: "string", required: true, minLength: 1 },
      ValidTo: { type: "string", required: true, minLength: 1 },
      ValidFrom: { type: "string", required: true, minLength: 1 },
      MaxUsage: { type: "number", required: true },
      MaxUsagePerCustomer: { type: "number", required: true },
      Note: { type: "string", required: false, maxLength: 500 },
      BenefitValue: {
        type: "number",
        required: true,
      },
    },
  },
  changeStatusPromotion: {
    body: {
      status: {
        type: "string",
        required: true,
        enum: [STATUS.ACTIVE, STATUS.INACTIVE],
      },
    },
  },
  updatePromotion: {
    body: {
      Name: { type: "string", required: true, minLength: 1, maxLength: 250 },
      Description: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 500,
      },
      Conditions: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 500,
      },
      SaleChannel: { type: "string", required: true, minLength: 1 },
      PromotionType: { type: "string", required: true, minLength: 1 },
      BenefitType: { type: "string", required: true, minLength: 1 },
      ValidTo: { type: "string", required: true, minLength: 1 },
      ValidFrom: { type: "string", required: true, minLength: 1 },
      MaxUsage: { type: "number", required: true },
      MaxUsagePerCustomer: { type: "number", required: true },
      Note: { type: "string", required: false, maxLength: 500 },
      BenefitValue: {
        type: "number",
        required: true,
      },
    },
  },
  //#endregion
  findAllDevice: {
    query: {
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      search: { type: "string", required: false },
      sortBy: { type: "string", required: false },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
      status: { type: "string", required: false },
    },
  },
  updateNotificationSetting: {
    body: {
      userId: { type: "string", required: false },
      notificationType: {
        type: "string",
        required: true,
        enum: ["INT_NOTI", "BUS_NOTI", "SYS_NOTI"],
      },
      maxRetry: {
        type: "number",
        required: true,
        custom: (value: number) => {
          if (!Number.isInteger(value))
            return "Số lần gửi lại tối đa phải là số nguyên";
          if (value < 0) return "Số lần gửi lại tối đa không được âm";
          return true;
        },
      },
      maxRetentionDays: {
        type: "number",
        required: true,
        custom: (value: number) => {
          if (!Number.isInteger(value))
            return "Số ngày lưu tối đa phải là số nguyên";
          if (value < 0) return "Số ngày lưu tối đa không được âm";
          if (value > 365)
            return "Số ngày lưu tối đa không được vượt quá 365 ngày";
          return true;
        },
      },
      isEnabled: { type: "boolean", required: false },
    },
  },
  getNotificationSetting: {
    body: {
      notificationType: {
        type: "string",
        required: true,
        enum: ["INT_NOTI", "BUS_NOTI", "SYS_NOTI"],
      },
    },
  },
  configureEmailSettings: {
    body: {
      host: {
        type: "string",
        required: true,
        minLength: 5,
        maxLength: 100,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Host không được để trống";
          if (value.length < 5) return "Host phải có ít nhất 5 ký tự";
          if (value.length > 100) return "Host không được vượt quá 100 ký tự";
          const hostPattern =
            /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$|^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/;
          if (!hostPattern.test(value))
            return "Host phải là địa chỉ server hợp lệ (ví dụ: smtp.gmail.com hoặc 192.168.1.1)";
          return true;
        },
      },
      port: {
        type: "number",
        required: true,
        custom: (value: any) => {
          if (value === undefined || value === null || value === "")
            return "Port không được để trống";
          const numValue = Number(value);
          if (isNaN(numValue)) return "Port phải là số";
          if (!Number.isInteger(numValue)) return "Port phải là số nguyên";
          if (numValue < 1 || numValue > 65535)
            return "Port phải là số nguyên dương trong phạm vi 1-65535";
          return true;
        },
      },
      email: {
        type: "email",
        required: true,
        maxLength: 255,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Email không được để trống";
          if (value.length > 255) return "Email không được vượt quá 255 ký tự";
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
            return "Email phải có định dạng hợp lệ (ví dụ: user@domain.com)";
          return true;
        },
      },
      password: {
        type: "string",
        required: true,
        minLength: 1,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Mật khẩu không được để trống";
          if (value.length < 1) return "Mật khẩu phải có ít nhất 1 ký tự";
          return true;
        },
      },
    },
  },
  getAllNotificationTemplate: {
    query: {
      search: {
        type: "string",
        required: false,
      },
      status: { type: "string", required: false },
      Type: { type: "string", required: false },
      NotiCategory: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: ["Name", "Type", "CreatedOn", "Language", "NotiCategory"],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },
  deleteNotificationTemplate: {
    params: {
      id: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (!/^\d+$/.test(value)) {
            return "ID phải là số";
          }
          return true;
        },
      },
    },
  },
  createNotificationTemplateLanguage: {
    body: {
      Id: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (!/^\d+$/.test(value)) {
            return "ID template phải là số";
          }
          return true;
        },
      },
      Subject: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 500,
        custom: (value: string) => {
          if (!value || value.trim().length === 0) {
            return "Tiêu đề không được để trống";
          }
          return true;
        },
      },
      Body: {
        type: "string",
        required: true,
        minLength: 1,
        custom: (value: string) => {
          if (!value || value.trim().length === 0) {
            return "Nội dung không được để trống";
          }
          return true;
        },
      },
      Note: {
        type: "string",
        required: false,
        maxLength: 1000,
      },
      Language: {
        type: "string",
        required: true,
        minLength: 2,
        maxLength: 10,
        pattern: /^[a-zA-Z-]+$/,
        custom: (value: string) => {
          if (!value || value.trim().length === 0) {
            return "Ngôn ngữ không được để trống";
          }
          if (!/^[a-zA-Z-]+$/.test(value)) {
            return "Mã ngôn ngữ chỉ được chứa chữ cái và dấu gạch ngang (ví dụ: vi, en, en-US)";
          }
          return true;
        },
      },
      IsHtml: {
        type: "boolean",
        required: false,
      },
    },
  },
  updateNotificationTemplateLanguage: {
    params: {
      id: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (!/^\d+$/.test(value)) {
            return "ID phải là số";
          }
          return true;
        },
      },
    },
    body: {
      Subject: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 500,
        custom: (value: string) => {
          if (value && value.trim().length === 0) {
            return "Tiêu đề không được để trống";
          }
          return true;
        },
      },
      Body: {
        type: "string",
        required: false,
        minLength: 1,
        custom: (value: string) => {
          if (value && value.trim().length === 0) {
            return "Nội dung không được để trống";
          }
          return true;
        },
      },
      Note: {
        type: "string",
        required: false,
        maxLength: 1000,
      },
      Language: {
        type: "string",
        required: false,
        minLength: 2,
        maxLength: 10,
        pattern: /^[a-zA-Z-]+$/,
        custom: (value: string) => {
          if (value && !/^[a-zA-Z-]+$/.test(value)) {
            return "Mã ngôn ngữ chỉ được chứa chữ cái và dấu gạch ngang (ví dụ: vi, en, en-US)";
          }
          return true;
        },
      },
      IsHtml: {
        type: "boolean",
        required: false,
      },
    },
  },

  //#region Department validation schemas
  createDepartment: {
    body: {
      code: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 20,
        pattern: /^[A-Za-z0-9._-]+$/,
        custom: (value: string) => {
          if (!/^[A-Za-z0-9._-]+$/.test(value)) {
            return "Mã phòng ban chỉ được chứa chữ cái, số, dấu gạch dưới, dấu chấm, dấu gạch ngang";
          }
          return true;
        },
      },
      name: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 200,
        pattern: /^[A-Za-zÀ-ỹ\s\d\-_()]+$/,
        custom: (value: string) => {
          if (!/^[A-Za-zÀ-ỹ\s\d\-_()]+$/.test(value)) {
            return "Tên phòng ban chỉ được chứa chữ cái, số, dấu cách và các ký tự đặc biệt cơ bản";
          }
          if (value.length > 200) {
            return "Tên phòng ban không được vượt quá 250 ký tự";
          }
          return true;
        },
      },
      parentId: {
        type: "string",
        required: false,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (value && !/^\d+$/.test(value)) {
            return "ID phòng ban cha phải là số";
          }
          return true;
        },
      },
      leaderId: {
        type: "string",
        required: false,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (value && !/^\d+$/.test(value)) {
            return "ID người lãnh đạo phải là số";
          }
          return true;
        },
      },
    },
  },

  updateDepartment: {
    params: {
      id: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (!/^\d+$/.test(value)) {
            return "ID phòng ban phải là số";
          }
          return true;
        },
      },
    },
    body: {
      code: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 50,
        pattern: /^[A-Za-z0-9._-]+$/,
        custom: (value: string) => {
          if (!/^[A-Za-z0-9._-]+$/.test(value)) {
            return "Mã phòng ban chỉ được chứa chữ cái, số, dấu gạch dưới, dấu chấm, dấu gạch ngang";
          }
          return true;
        },
      },
      name: {
        type: "string",
        required: true,
        minLength: 2,
        maxLength: 250,
        pattern: /^[A-Za-zÀ-ỹ\s\d\-_()]+$/,
        custom: (value: string) => {
          if (!/^[A-Za-zÀ-ỹ\s\d\-_()]+$/.test(value)) {
            return "Tên phòng ban chỉ được chứa chữ cái, số, dấu cách và các ký tự đặc biệt cơ bản";
          }
          if (value.length > 250) {
            return "Tên phòng ban không được vượt quá 250 ký tự";
          }
          return true;
        },
      },
      parentId: {
        type: "string",
        required: false,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (value && !/^\d+$/.test(value)) {
            return "ID phòng ban cha phải là số";
          }
          return true;
        },
      },
      leaderId: {
        type: "string",
        required: false,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (value && !/^\d+$/.test(value)) {
            return "ID người lãnh đạo phải là số";
          }
          return true;
        },
      },
      departmentType: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 50,
        pattern: /^[A-Za-z0-9_-]+$/,
        custom: (value: string) => {
          if (value && !/^[A-Za-z0-9_-]+$/.test(value)) {
            return "Loại phòng ban chỉ được chứa chữ cái, số, dấu gạch dưới và dấu gạch ngang";
          }
          return true;
        },
      },
      status: {
        type: "string",
        required: false,
        enum: ["ACT", "INA", "DEL"],
        custom: (value: string) => {
          if (value && !["ACT", "INA", "DEL"].includes(value)) {
            return "Trạng thái phòng ban phải là ACT, INA hoặc DEL";
          }
          return true;
        },
      },
    },
  },

  getDepartmentById: {
    params: {
      id: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (!/^\d+$/.test(value)) {
            return "ID phòng ban phải là số";
          }
          return true;
        },
      },
    },
  },

  deleteDepartment: {
    params: {
      id: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (!/^\d+$/.test(value)) {
            return "ID phòng ban phải là số";
          }
          return true;
        },
      },
    },
  },
  //#endregion

  // Employee validation schemas
  findAllEmployee: {
    query: {
      search: {
        type: "string",
        required: false,
      },
      status: { type: "string", required: false },

      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: [
          "createdOn",
          "modifiedOn",
          "employeeCode",
          "firstName",
          "lastName",
          "fullName",
          "email",
          "phone",
        ],
      },
      sortDirection: {
        type: "string",
        required: false,
        enum: ["asc", "desc"],
      },
    },
  },

  createEmployee: {
    body: {
      userId: { type: "string", required: false },
      userName: {
        type: "string",
        required: false,
        minLength: 2,
        maxLength: 100,
      },
      employeeCode: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 20,
      },
      firstName: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
      },
      lastName: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
      },
      dateOfBirth: {
        type: "string",
        required: false,
        custom: (value) => {
          if (!value) return true;
          const date = new Date(value);
          return !isNaN(date.getTime()) || "Invalid date format";
        },
      },
      gender: {
        type: "string",
        required: false,
        enum: ["Male", "Female", "Other"],
      },
      nationalId: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 20,
      },
      address: { type: "string", required: false },
      phone: { type: "string", required: false, pattern: /^[+]?[\d\s\-()]+$/ },
      email: {
        type: "string",
        required: false,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
      maritalStatus: {
        type: "string",
        required: false,
        enum: ["S", "M", "D", "W"],
      },
    },
  },

  updateEmployee: {
    params: {
      id: { type: "string", required: true },
    },
    body: {
      userId: { type: "string", required: false },
      userName: {
        type: "string",
        required: false,
        minLength: 2,
        maxLength: 100,
      },
      firstName: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 100,
      },
      lastName: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 100,
      },
      dateOfBirth: {
        type: "string",
        required: false,
        custom: (value) => {
          if (!value) return true;
          const date = new Date(value);
          return !isNaN(date.getTime()) || "Invalid date format";
        },
      },
      gender: {
        type: "string",
        required: false,
        enum: ["Male", "Female", "Other"],
      },
      nationalId: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 20,
      },
      address: { type: "string", required: false },
      phone: { type: "string", required: false, pattern: /^[+]?[\d\s\-()]+$/ },
      email: {
        type: "string",
        required: false,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      },
      maritalStatus: {
        type: "string",
        required: false,
        enum: ["S", "M", "D", "W"],
      },
    },
  },

  // Employee Excel import validation
  importEmployeeRow: {
    body: {
      employeeCode: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 20,
      },
      firstName: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
      },
      lastName: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 100,
      },
      userId: { type: "string", required: false },
      userName: {
        type: "string",
        required: false,
        minLength: 2,
        maxLength: 100,
      },
      dateOfBirth: {
        type: "string",
        required: false,
        custom: (value) => {
          if (!value) return true;

          // Parse date from Vietnamese format - inline implementation
          try {
            const formats = [
              /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // DD/MM/YYYY
              /^(\d{4})-(\d{1,2})-(\d{1,2})$/, // YYYY-MM-DD
              /^(\d{1,2})-(\d{1,2})-(\d{4})$/, // DD-MM-YYYY
            ];

            for (const format of formats) {
              const match = value.match(format);
              if (match) {
                if (format === formats[0] || format === formats[2]) {
                  // DD/MM/YYYY or DD-MM-YYYY format
                  const [, day, month, year] = match;
                  const date = new Date(
                    parseInt(year),
                    parseInt(month) - 1,
                    parseInt(day)
                  );
                  return !isNaN(date.getTime()) || "Ngày sinh không hợp lệ";
                } else {
                  // YYYY-MM-DD format
                  const date = new Date(value);
                  return !isNaN(date.getTime()) || "Ngày sinh không hợp lệ";
                }
              }
            }

            return "Ngày sinh không đúng định dạng (DD/MM/YYYY hoặc YYYY-MM-DD)";
          } catch (error) {
            return "Ngày sinh không đúng định dạng (DD/MM/YYYY hoặc YYYY-MM-DD)";
          }
        },
      },
      gender: {
        type: "string",
        required: false,
        enum: ["Male", "Female", "Other"],
      },
      nationalId: {
        type: "string",
        required: false,
        minLength: 1,
        maxLength: 20,
      },
      address: { type: "string", required: false, maxLength: 500 },
      phone: {
        type: "string",
        required: false,
        pattern: /^[+]?[\d\s\-()]+$/,
        maxLength: 20,
      },
      email: {
        type: "string",
        required: false,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        maxLength: 100,
      },
      maritalStatus: {
        type: "string",
        required: false,
        enum: ["S", "M", "D", "W"],
      },
    },
  },

  //#region Category validation schemas
  createCategory: {
    body: {
      name: { type: "string", required: true, minLength: 1, maxLength: 255 },
      categoryCode: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 50,
        pattern: /^[A-Za-z0-9._-]+$/,
      },
      pid: { type: "string", required: false, pattern: /^\d+$/ },
      description: { type: "string", required: false, maxLength: 500 },
      note: { type: "string", required: false, maxLength: 500 },
    },
  },
  updateCategory: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
    body: {
      name: { type: "string", required: true, minLength: 1, maxLength: 255 },
      categoryCode: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 50,
        pattern: /^[A-Za-z0-9._-]+$/,
      },
      pid: { type: "string", required: false, pattern: /^\d+$/ },
      description: { type: "string", required: false, maxLength: 500 },
      note: { type: "string", required: false, maxLength: 500 },
      status: {
        type: "string",
        required: false,
        enum: [STATUS.ACTIVE, STATUS.INACTIVE, STATUS.DELETED],
      },
    },
  },
  deleteCategory: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
  },
  getCategoryById: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
  },
  getCategories: {
    query: {
      startDate: { type: "string", required: false },
      endDate: { type: "string", required: false },
      status: { type: "string", required: false },
      level: { type: "number", required: false },
    },
  },
  getAllCategories: {
    query: {
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      level: { type: "number", required: false },
      startDate: { type: "string", required: false },
      endDate: { type: "string", required: false },
      sortBy: { type: "string", required: false, enum: ["id", "name", "categoryCode", "description", "level", "status", "createdOn", "modifiedOn"] },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  getDepartments: {
    query: {
      level: { type: "number", required: false },
      status: { type: "string", required: false },
      startDate: { type: "string", required: false },
      endDate: { type: "string", required: false },
    },
  },
  //#endregion

  importDiscount: {
    body: {
      name: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 255,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Tên chiết khấu không được để trống";
          if (value.length < 1) return "Tên chiết khấu phải có ít nhất 1 ký tự";
          return true;
        },
      },
      productCode: {
        type: "string",
        required: true,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Mã sản phẩm không được để trống";
          if (value.length < 1) return "Mã sản phẩm phải có ít nhất 1 ký tự";
          return true;
        },
      },
      description: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 500,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Mô tả chiết khấu không được để trống";
          if (value.length < 1)
            return "Mô tả chiết khấu phải có ít nhất 1 ký tự";
          return true;
        },
      },
      discountValue: {
        type: "number",
        required: true,
        custom: (value: number, req?: any) => {
          if (value <= 0) return "Giá trị chiết khấu phải lớn hơn 0";
          return true;
        },
      },
      discountType: {
        type: "string",
        required: true,
        enum: ["PERCENTAGE", "FIXED_AMOUNT"],
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Loại chiết khấu không được để trống";
          if (value.length < 1)
            return "Loại chiết khấu phải có ít nhất 1 ký tự";
          return true;
        },
      },
      validFrom: {
        type: "string",
        required: true,
        custom: (value: string) => {
          const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
          if (!value || value.trim().length === 0)
            return "Ngày bắt đầu không được để trống";
          if (!dateRegex.test(value))
            return "Ngày bắt đầu phải theo định dạng YYYY-MM-DD";
          const date = new Date(value);
          if (isNaN(date.getTime())) return "Ngày bắt đầu không hợp lệ";
          return true;
        },
      },
      validTo: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (value && value !== "Invalid Date") {
            const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!dateRegex.test(value))
              return "Ngày kết thúc phải theo định dạng YYYY-MM-DD";
            const toDate = new Date(value);
            if (isNaN(toDate.getTime())) return "Ngày kết thúc không hợp lệ";
          }
          return true;
        },
      },
      note: { type: "string", required: false, maxLength: 500 },
      minQuantity: {
        type: "number",
        required: true,
        custom: (value: number) => {
          if (value <= 0) return "Số lượng tối thiểu phải lớn hơn 0";
          return true;
        },
      },
    },
  },
  listCustomerRanks: {
    query: {
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: ["CreatedOn", "Code", "DisplayAs", "Sequence"],
      },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  createCustomerRank: {
    body: {
      code: { type: "string", required: true, maxLength: 50 },
      description: { type: "string", required: false, maxLength: 255 },
      displayAs: { type: "string", required: false, maxLength: 100 },
    },
  },
  updateCustomerRank: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
    body: {
      code: { type: "string", required: false, maxLength: 50 },
      description: { type: "string", required: false, maxLength: 255 },
      sequence: { type: "number", required: false },
      displayAs: { type: "string", required: false, maxLength: 100 },
    },
  },
  //#region Order validation schemas
  getOrdersOfUser: {
    query: {
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      search: { type: "string", required: false },
      searchBy: { type: "string", required: false },
      status: { type: "string", required: false },
      fromDate: { type: "string", required: false },
      toDate: { type: "string", required: false },
      sortBy: { type: "string", required: false },
      sortDirection: { type: "string", required: false },
    },
  },
  getOrderDetail: {
    params: { id: { type: "string", required: true, pattern: /^\d+$/ } },
  },
  //#region ProductPrice validation schemas
  getAllProductPrice: {
    query: {
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      Currency: { type: "string", required: false },
      startDateFrom: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (!value) return true;
          const date = new Date(value);
          if (isNaN(date.getTime()))
            return "startDateFrom không đúng định dạng ngày";
          return true;
        },
      },
      startDateTo: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (!value) return true;
          const date = new Date(value);
          if (isNaN(date.getTime()))
            return "startDateTo không đúng định dạng ngày";
          return true;
        },
      },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: [
          "Name",
          "Category",
          "ApplyOn",
          "ApplyFor",
          "Currency",
          "UnitPriceBT",
          "UnitPriceAT",
          "TaxAmt",
          "TaxRate",
          "Status",
          "CreatedOn",
        ],
      },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  getProductPriceHistory: {
    params: {
      productId: { type: "string", required: true },
    },
    query: {
      search: { type: "string", required: false },
      Currency: { type: "string", required: false },
      ApplyFor: { type: "string", required: false },
      Status: { type: "string", required: false },
      startDateFrom: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (!value) return true;
          const date = new Date(value);
          if (isNaN(date.getTime()))
            return "startDateFrom không đúng định dạng ngày";
          return true;
        },
      },
      startDateTo: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (!value) return true;
          const date = new Date(value);
          if (isNaN(date.getTime()))
            return "startDateTo không đúng định dạng ngày";
          return true;
        },
      },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: [
          "Name",
          "Category",
          "ApplyOn",
          "ApplyFor",
          "Currency",
          "UnitPriceBT",
          "UnitPriceAT",
          "TaxAmt",
          "TaxRate",
          "Status",
          "CreatedOn",
        ],
      },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  getActiveProductPrice: {
    params: {
      productId: { type: "string", required: true },
    },
    query: {
      search: { type: "string", required: false },
      Currency: { type: "string", required: false },
      ApplyFor: { type: "string", required: false },
      Status: { type: "string", required: false },
      startDateFrom: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (!value) return true;
          const date = new Date(value);
          if (isNaN(date.getTime()))
            return "startDateFrom không đúng định dạng ngày";
          return true;
        },
      },
      startDateTo: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (!value) return true;
          const date = new Date(value);
          if (isNaN(date.getTime()))
            return "startDateTo không đúng định dạng ngày";
          return true;
        },
      },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: {
        type: "string",
        required: false,
        enum: [
          "Name",
          "Category",
          "ApplyOn",
          "ApplyFor",
          "Currency",
          "UnitPriceBT",
          "UnitPriceAT",
          "TaxAmt",
          "TaxRate",
          "Status",
          "CreatedOn",
        ],
      },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },
  getLatestProductPrice: {
    params: {
      productId: { type: "string", required: true, pattern: /^\d+$/ },
    },
    query: {
      applyFor: { type: "string", required: false, maxLength: 50 },
    },
  },
  createProductPrice: {
    body: {
      ProductId: { type: "string", required: true, pattern: /^\d+$/ },
      Name: { type: "string", required: true, minLength: 1, maxLength: 255 },
      Category: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 255,
      },
      ApplyOn: {
        type: "string",
        required: true,
        custom: (value: string) => {
          if (!value) return "ApplyOn không được để trống";
          const date = new Date(value);
          if (isNaN(date.getTime())) return "ApplyOn không đúng định dạng ngày";
          return true;
        },
      },
      Currency: { type: "string", required: false, maxLength: 10 },
      ApplyFor: { type: "string", required: true, minLength: 1 },
      UnitPriceBT: {
        type: "number",
        required: true,
        custom: (v: number) => (v >= 0 ? true : "UnitPriceBT không được âm"),
      },
      UnitPriceAT: {
        type: "number",
        required: true,
        custom: (v: number) => (v >= 0 ? true : "UnitPriceAT không được âm"),
      },
      TaxAmt: {
        type: "number",
        required: true,
        custom: (v: number) => (v >= 0 ? true : "TaxAmt không được âm"),
      },
      TaxRate: {
        type: "number",
        required: true,
        custom: (v: number) => (v >= 0 ? true : "TaxRate không được âm"),
      },
      Note: { type: "string", required: false, maxLength: 1000 },
      Status: { type: "string", required: true, enum: ["ACT", "INA", "DEL"] },
    },
  },
  //#endregion
  createDiscount: {
    body: {
      name: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 255,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Tên chiết khấu không được để trống";
          if (value.length < 1) return "Tên chiết khấu phải có ít nhất 1 ký tự";
          return true;
        },
      },
      productId: { type: "string", required: true },
      description: {
        type: "string",
        required: true,
        minLength: 1,
        maxLength: 500,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Mô tả chiết khấu không được để trống";
          if (value.length < 1)
            return "Mô tả chiết khấu phải có ít nhất 1 ký tự";
          return true;
        },
      },
      discountValue: {
        type: "number",
        required: true,
        custom: (value: number, req?: any) => {
          if (value <= 0) return "Giá trị chiết khấu phải lớn hơn 0";

          // Validate dựa trên loại chiết khấu
          if (req?.body?.discountType === "PERCENTAGE") {
            if (value > 50)
              return "Giá trị chiết khấu phần trăm không được vượt quá 50%";
          } else if (req?.body?.discountType === "FIXED_AMOUNT") {
            if (value > 10000000000)
              return "Giá trị chiết khấu cố định không được vượt quá 10 tỷ VNĐ";
          }
          return true;
        },
      },
      discountType: {
        type: "string",
        required: true,
        enum: ["PERCENTAGE", "FIXED_AMOUNT"],
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Loại chiết khấu không được để trống";
          if (value.length < 1)
            return "Loại chiết khấu phải có ít nhất 1 ký tự";
          return true;
        },
      },
      validFrom: {
        type: "string",
        required: true,
        custom: (value: string) => {
          if (!value || value.trim().length === 0)
            return "Ngày bắt đầu không được để trống";
          return true;
        },
      },
      validTo: {
        type: "string",
        required: false,
        custom: (value: string) => {
          if (value && value !== "Invalid Date" && isNaN(Date.parse(value)))
            return "Ngày kết thúc không hợp lệ";
          return true;
        },
      },
      note: { type: "string", required: false, maxLength: 500 },
      minQuantity: {
        type: "number",
        required: true,
        custom: (value: number) => {
          if (value <= 0) return "Số lượng tối thiểu phải lớn hơn 0";
          return true;
        },
      },
    },
  },
  createPromotionDetail: {
    body: {
      ProductId: { type: "string", required: true, minLength: 1 },
      Quantity: { type: "number", required: true },
      Price: { type: "number", required: true },
      Note: { type: "string", required: false },
    },
  },
  getProductsWithUnitPrice: {
    query: {
      search: { type: "string", required: false },
      status: { type: "string", required: false },
      pageNum: { type: "number", required: true },
      pageSize: { type: "number", required: true },
      sortBy: { type: "string", required: false, enum: ["id", "productCode", "name", "status", "createdOn", "modifiedOn"] },
      sortDirection: { type: "string", required: false, enum: ["asc", "desc"] },
    },
  },

  getAllVouchers: {
    query: {
        search: { type: "string", required: false},
        status: { type: "string", required: false},
        pageNum: { type: "number", required: true},
        pageSize: { type: "number", required: true},
        sortDirection: {
            type: "string",
            required: false,
            enum: ["asc", "desc"],
        },
    },
  },

  createVoucher: {
    body: {
        code: {
            type: "string",
            required: true,
            minLength: 1,
            maxLength: 50,
            pattern: /^[A-Za-z0-9]+$/,
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Mã voucher không được để trống";
                if (!/^[A-Za-z0-9]+$/.test(value)) return "Mã voucher chỉ được chứa chữ cái, số";
                return true;
            }
        },
        description: {
            type: "string",
            required: true,
            minLength: 1,
            maxLength: 500,
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Mô tả không được để trống";
                return true;
            }
        },
        forCustomerId: {
            type: "array",
            required: false,
            custom: (value: any) => {
                if (value && !Array.isArray(value)) return "Danh sách khách hàng phải là mảng";
                if (value && value.some((id: any) => !Number.isInteger(Number(id)) || Number(id) <= 0)) return "Tất cả ID khách hàng phải là số nguyên dương";
                return true;
            }
        },
        voucherType: {
            type: "string",
            required: true,
            enum: ["Tiền", "Phần trăm"],
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Hình thức voucher không được để trống";
                return true;
            }
        },
        discountValue: {
            type: "number",
            required: true,
            custom: (value: number, req?: any) => {
                if (value <= 0) return "Giá trị voucher phải lơn hơn 0";
                if (value > 9999999999) return "Giá trị voucher tối đa 10 chữ số";
                if (req?.body?.voucherType === "Phần trăm"){
                    if (value > 50) return "Giá trị phần trăm không được vượt quá 50%";
                }
                return true;
            }
        },
        minOrderValue: {
            type: "number",
            required: true,
            custom: (value: number) => {
                if (value <= 0) return "Giá trị đơn hàng tối thiểu phải lớn hơn 0";
                if (value > 9999999999) return "Giá trị đơn hàng tối thiểu tối đa 10 chữ số";
                return true;
            }
        },
        validFrom: {
            type: "string",
            required: true,
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Thời gian bắt đầu không được để trống";
                const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
                if (!dateRegex.test(value)) return "Thời gian bắt đầu phải theo định dạng dd/MM/yyyy";
                const [, day, month, year] = value.match(dateRegex) || [];
                const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                if (isNaN(date.getTime())) return "Thời gian bắt đầu không hợp lệ";
                return true;
            }
        },
        validTo: {
            type: "string",
            required: true,
            custom: (value: string, req?: any) => {
                if (!value || value.trim().length === 0) return "Thời gian kết thúc không được để trống";
                const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
                if (!dateRegex.test(value)) return "Thời gian kết thúc phải theo định dạng dd/mm/yyyy";         
                const [, day, month, year] = value.match(dateRegex) || [];
                const toDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                if (isNaN(toDate.getTime())) return "Thời gian kết thúc không hợp lệ";
                if (req?.body?.validFrom){
                    const fromMatch = req.body.validFrom.match(dateRegex);
                    if (fromMatch){
                        const [, fromDay, fromMonth, fromYear] = fromMatch;
                        const fromDate = new Date(parseInt(fromYear), parseInt(fromMonth) - 1, parseInt(fromDay));
                        if (toDate <= fromDate) return "Thời gian kết thúc phải sau thời gian bắt đầu";
                    }
                }
                return true;
            }
        },
        maxUsage: {
            type: "number",
            required: true,
            custom: (value: number) => {
                if (value <= 0) return "Số lượng voucher phải lớn hơn 0";
                if (!Number.isInteger(value)) return "Số lượng voucher phải là số nguyên";
                if (value > 99999) return "Số lượng voucher tối đa 5 chữ số";
                return true;
            }
        },
    },
  },

  updateVoucher: {
    params: {
      id: {
        type: "string",
        required: true,
        pattern: /^\d+$/,
        custom: (value: string) => {
          if (!/^\d+$/.test(value)) {
            return "ID voucher phải là số";
          }
          return true;
        },
      },
    },
    body: {
        code: {
            type: "string",
            required: false,
            minLength: 1,
            maxLength: 50,
            pattern: /^[A-Za-z0-9]+$/,
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Mã voucher không được để trống";
                if (!/^[A-Za-z0-9]+$/.test(value)) return "Mã voucher chỉ được chứa chữ cái, số";
                return true;
            }
        },
        description: {
            type: "string",
            required: false,
            minLength: 1,
            maxLength: 500,
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Mô tả không được để trống";
                return true;
            }
        },
        forCustomerId: {
            type: "array",
            required: false,
            custom: (value: any) => {
                if (value && !Array.isArray(value)) return "Danh sách khách hàng phải là mảng";
                if (value && value.some((id: any) => !Number.isInteger(Number(id)) || Number(id) <= 0)) return "Tất cả ID khách hàng phải là số nguyên dương";
                return true;
            }
        },
        voucherType: {
            type: "string",
            required: false,
            enum: ["Tiền", "Phần trăm"],
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Hình thức voucher không được để trống";
                return true;
            }
        },
        discountValue: {
            type: "number",
            required: false,
            custom: (value: number, req?: any) => {
                if (value <= 0) return "Giá trị voucher phải lơn hơn 0";
                if (value > 9999999999) return "Giá trị voucher tối đa 10 chữ số";
                if (req?.body?.voucherType === "Phần trăm"){
                    if (value > 50) return "Giá trị phần trăm không được vượt quá 50%";
                }
                return true;
            }
        },
        minOrderValue: {
            type: "number",
            required: false,
            custom: (value: number) => {
                if (value <= 0) return "Giá trị đơn hàng tối thiểu phải lớn hơn 0";
                if (value > 9999999999) return "Giá trị đơn hàng tối thiểu tối đa 10 chữ số";
                return true;
            }
        },
        validFrom: {
            type: "string",
            required: false,
            custom: (value: string) => {
                if (!value || value.trim().length === 0) return "Thời gian bắt đầu không được để trống";
                const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
                if (!dateRegex.test(value)) return "Thời gian bắt đầu phải theo định dạng dd/MM/yyyy";
                const [, day, month, year] = value.match(dateRegex) || [];
                const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                if (isNaN(date.getTime())) return "Thời gian bắt đầu không hợp lệ";
                return true;
            }
        },
        validTo: {
            type: "string",
            required: false,
            custom: (value: string, req?: any) => {
                if (!value || value.trim().length === 0) return "Thời gian kết thúc không được để trống";
                const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
                if (!dateRegex.test(value)) return "Thời gian kết thúc phải theo định dạng dd/mm/yyyy";         
                const [, day, month, year] = value.match(dateRegex) || [];
                const toDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                if (isNaN(toDate.getTime())) return "Thời gian kết thúc không hợp lệ";
                if (req?.body?.validFrom){
                    const fromMatch = req.body.validFrom.match(dateRegex);
                    if (fromMatch){
                        const [, fromDay, fromMonth, fromYear] = fromMatch;
                        const fromDate = new Date(parseInt(fromYear), parseInt(fromMonth) - 1, parseInt(fromDay));
                        if (toDate <= fromDate) return "Thời gian kết thúc phải sau thời gian bắt đầu";
                    }
                }
                return true;
            }
        },
        maxUsage: {
            type: "number",
            required: false,
            custom: (value: number) => {
                if (value <= 0) return "Số lượng voucher phải lớn hơn 0";
                if (!Number.isInteger(value)) return "Số lượng voucher phải là số nguyên";
                if (value > 99999) return "Số lượng voucher tối đa 5 chữ số";
                return true;
            }
        },
    },
  },

  deleteVoucher: {
    params: {
        id: {
            type: "string",
            required: true,
            pattern: /^\d+$/,
            custom: (value: string) => {
                if (!/^\d+$/.test(value)) {
                    return "ID voucher phải là số";
                }
                return true;
            },
        },
    },
  },
};

// Field name mapping for Vietnamese display
const FIELD_NAME_MAPPING: Record<string, string> = {
  ...USER_COLUMN_HEADER_VI,
  // Department field mappings
  code: "Mã phòng ban",
  name: "Tên phòng ban",
  parentId: "ID phòng ban cha",
  leaderId: "ID người lãnh đạo",
  departmentType: "Loại phòng ban",
  status: "Trạng thái phòng ban",
  id: "ID phòng ban",
  ...DISCOUNT_COLUMN_HEADER_VI,
};

// Helper function to get Vietnamese field name
const getVietnameseFieldName = (fieldName: string): string => {
  return FIELD_NAME_MAPPING[fieldName] || fieldName;
};

// Enhanced validation function
const validateField = (
  value: any,
  rule: ValidationRule,
  fieldName: string,
  req?: any
): string[] => {
  const errors: string[] = [];
  const vietnameseFieldName = getVietnameseFieldName(fieldName);

  if (
    rule.required &&
    (value === undefined || value === null || value === "")
  ) {
    errors.push(`${vietnameseFieldName} không được để trống`);
    return errors;
  }

  if (value === undefined || value === null || value === "") return errors;

  switch (rule.type) {
    case "string":
      if (typeof value !== "string")
        errors.push(`${vietnameseFieldName} phải là 1 chuỗi kí tự`);
      break;
    case "email":
      if (
        typeof value !== "string" ||
        (rule.pattern && !rule.pattern.test(value))
      ) {
        errors.push(`${vietnameseFieldName} phải là email hợp lệ`);
      }
      break;
    case "password":
      if (typeof value !== "string")
        errors.push(`${vietnameseFieldName} phải là 1 chuỗi kí tự`);
      if (rule.pattern && !rule.pattern.test(value))
        errors.push(`${vietnameseFieldName} không hợp lệ`);
      break;
    case "phone":
      if (typeof value !== "string")
        errors.push(`${vietnameseFieldName} phải là 1 chuỗi kí tự`);
      if (rule.pattern && !rule.pattern.test(value))
        errors.push(`${vietnameseFieldName} không hợp lệ`);
      break;
    case "number":
      if (typeof value !== "number" && isNaN(Number(value)))
        errors.push(`${vietnameseFieldName} phải là 1 số`);
      break;
    case "boolean":
      if (typeof value !== "boolean")
        errors.push(`${vietnameseFieldName} phải thuộc kiểu boolean`);
      break;
    case "array":
      if (!Array.isArray(value))
        errors.push(`${vietnameseFieldName} phải là 1 mảng`);
      break;
  }

  if (typeof value === "string") {
    if (rule.minLength && value.length < rule.minLength) {
      errors.push(
        `${vietnameseFieldName} phải có ít nhất ${rule.minLength} kí tự`
      );
    }
    if (rule.maxLength && value.length > rule.maxLength) {
      errors.push(
        `${vietnameseFieldName} không được có nhiều hơn ${rule.maxLength} kí tự`
      );
    }
  }

  if (rule.enum && !rule.enum.includes(value)) {
    errors.push(
      `${vietnameseFieldName} phải thuộc các giá trị sau: ${rule.enum.join(
        ", "
      )}`
    );
  }

  if (rule.custom) {
    const result = rule.custom(value, req);
    if (result !== true)
      errors.push(
        typeof result === "string"
          ? result
          : `${vietnameseFieldName} không hợp lệ`
      );
  }

  return errors;
};

export const validateRequest = (schemaName: keyof typeof validationSchemas) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const schema = validationSchemas[schemaName];
    if (!schema) {
      return next(new Error(`Validation schema "${schemaName}" not found.`));
    }

    const errors: Record<string, string[]> = {};

    const validateSection = (
      sectionName: keyof ValidationSchema,
      data: any
    ) => {
      const sectionSchema = schema[sectionName];
      if (!sectionSchema || !data) {
        return;
      }

      if (sectionName === "body" && "" in sectionSchema) {
        const rule = sectionSchema[""];
        const fieldErrors = validateField(data, rule, "body");
        if (fieldErrors.length > 0) {
          errors["body"] = fieldErrors;
        }
        return;
      }

      for (const [fieldName, rule] of Object.entries(sectionSchema)) {
        let value = data[fieldName];
        if (
          (sectionName === "query" || sectionName === "params") &&
          value !== undefined
        ) {
          if (rule.type === "number" && !isNaN(Number(value))) {
            value = Number(value);
          } else if (
            rule.type === "boolean" &&
            (value === "true" || value === "false")
          ) {
            value = value === "true";
          }
        }

        const fieldErrors = validateField(value, rule, fieldName, req);
        if (fieldErrors.length > 0) {
          if (!errors[fieldName]) {
            errors[fieldName] = [];
          }
          errors[fieldName].push(...fieldErrors);
        }
      }
    };

    validateSection("params", req.params);
    validateSection("query", req.query);
    validateSection("body", req.body);

    if (Object.keys(errors).length > 0) {
      res
        .status(400)
        .json(ResponseHelper.validationError(errors, "Validation failed"));
      return;
    }

    next();
  };
};

export const validateImportEmployeeRow = (row: EmployeeImportRow): string[] => {
  const schema = validationSchemas.importEmployeeRow.body;
  const errors: string[] = [];

  if (schema) {
    for (const [fieldName, rule] of Object.entries(schema)) {
      const key = fieldName as keyof EmployeeImportRow;
      const fieldErrors = validateField(row[key], rule, fieldName);
      errors.push(...fieldErrors);
    }
  }

  return errors;
};

export const validateImportUserRow = (row: UserImportRow): string[] => {
  const schema = validationSchemas.importUserRow.body;
  const errors: string[] = [];

  if (schema) {
    for (const [fieldName, rule] of Object.entries(schema)) {
      const key = fieldName as keyof UserImportRow;
      const fieldErrors = validateField(row[key], rule, fieldName);
      errors.push(...fieldErrors);
    }
  }

  return errors;
};

export const validateImportDiscountRow = (row: DiscountImportRow): string[] => {
  const schema = validationSchemas.importDiscount.body;
  const errors: string[] = [];

  if (schema) {
    for (const [fieldName, rule] of Object.entries(schema)) {
      const key = fieldName as keyof DiscountImportRow;
      const fieldErrors = validateField(row[key], rule, fieldName, undefined);
      errors.push(...fieldErrors);
    }
  }

  return errors;
};

export const validateId = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const id = req?.params?.id ?? req?.body?.id;
  if (!id || !/^\d+$/.test(id)) {
    res
      .status(400)
      .json(ResponseHelper.error("Invalid ID format", "INVALID_ID"));
    return;
  }
  next();
};

export const sanitizeInput = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const sanitize = (obj: any) => {
    for (const key in obj) {
      if (typeof obj[key] === "string" && key !== "password") {
        obj[key] = obj[key]
          .trim()
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
          .replace(/\0/g, "");
      }
    }
  };

  if (req.body) sanitize(req.body);
  if (req.query) sanitize(req.query);

  next();
};

export { validationSchemas };
