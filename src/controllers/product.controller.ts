import { Response, Request } from "express";
import * as productService from "../services/product.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { ResponseHelper } from "../utils/response";
import {
  AuthenticatedRequest,
  ParamsRequest,
  QueryRequest,
} from "../types/request";
import { CreateProductRequest, UpdateProductRequest } from "../types/request/product";
import { BaseListRequest } from "../types/request/base";
import { GetProductForSelectResponse } from "../types/response/product";
import * as productExcelService from "../services/productExcel.service";
import { ExportFormat, ExcelColumnConfig } from "../types/request/userExcel";
import { ExcelTemplate, PRODUCT_IMPORT_COLUMNS, PRODUCT_IMPORT_SAMPLE, PRODUCT_IMPORT_GUIDE } from "../utils/excel/excelTemplate";

export const listProducts = catchAsyncErrorWithCode(
  async (req: QueryRequest<BaseListRequest>, res: Response) => {
    const result = await productService.listProducts(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getProductsForSelect = catchAsyncErrorWithCode(
  async (
    req: QueryRequest<{ search?: string }>,
    res: Response<GetProductForSelectResponse>
  ) => {
    const result = await productService.getProductsForSelect(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const createProduct = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{}, CreateProductRequest>, res: Response) => {
    const result = await productService.createProduct(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_ERROR"
);

export const updateProduct = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{ id: string }, UpdateProductRequest>, res: Response) => {
    const result = await productService.updateProduct(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_ERROR"
);

export const getProductDetail = catchAsyncErrorWithCode(
  async (req: ParamsRequest<{ id: string }>, res: Response) => {
    const result = await productService.getProductDetail(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const deleteProduct = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest<{ id: string }, {}>, res: Response) => {
    const result = await productService.deleteProduct(req);
    res.status(result.statusCode).json(result);
  },
  "DELETE_ERROR"
);

export const getProductCountGroupedByCategory = catchAsyncErrorWithCode(
  async (req: QueryRequest<BaseListRequest>, res: Response) => {
    const result = await productService.getProductCountGroupedByCategory(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getUserProducts = catchAsyncErrorWithCode(
  async (req: QueryRequest<BaseListRequest & { username?: string }>, res: Response) => {
    const username = req.query.username as string;
    if (!username) {
      res.status(400).json(
        ResponseHelper.error("Username is required", "MISSING_USERNAME", 400)
      );
      return;
    }
    const result = await productService.getUserProducts(username, req as any);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
);

export const getProductsByType = catchAsyncErrorWithCode(
  async (req: ParamsRequest<{ productType: string }> & QueryRequest<BaseListRequest>, res: Response) => {
    const productType = req.params.productType as string;
    if (!productType) {
      res.status(400).json(
        ResponseHelper.error("ProductType is required", "MISSING_PRODUCT_TYPE", 400)
      );
      return;
    }
    const result = await productService.getProductsByType(productType, req as any);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
); 

export const getProductsWithUnitPrice = catchAsyncErrorWithCode(
  async (req: QueryRequest<{
    pageNum?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    applyFor?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  }>, res: Response) => {
    const result = await productService.getProductsWithUnitPrice(req);
    res.status(result.statusCode).json(result);
  },
  "FETCH_ERROR"
); 

export const importProducts = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{}, { parsedRows: any[] }>,
    res: Response
  ) => {
    const result = await productExcelService.importProducts(
      (req.body as any).parsedRows,
      req.user.name
    );
    res.status(result.statusCode).json(result);
  },
  "IMPORT_ERROR"
);

export const exportProducts = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{}, {}>,
    res: Response
  ) => {
    const format = (req.query.format as ExportFormat) || 'xlsx';
    const { fileBuffer, fileName, contentType } = await productExcelService.exportProducts(format as any);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(fileBuffer);
  },
  "EXPORT_ERROR"
); 

export const downloadProductImportTemplate = catchAsyncErrorWithCode(
  async (
    req: AuthenticatedRequest<{}, {}>,
    res: Response
  ) => {
    const buffer = await ExcelTemplate.generateImportTemplate(
      PRODUCT_IMPORT_COLUMNS,
      PRODUCT_IMPORT_SAMPLE,
      PRODUCT_IMPORT_GUIDE,
      'Data mẫu',
      'Hướng dẫn nhập'
    );

    const fileName = `product_import_template.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(buffer);
  },
  "EXPORT_ERROR"
);

