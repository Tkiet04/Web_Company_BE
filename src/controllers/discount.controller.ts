import { Request, Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { AuthWithBody, BodyRequest, QueryRequest } from "../types/request/base";
import { CreateDiscountRequest, GetAllDiscountsBaseRequest, UpdateDiscountRequest } from "../types/request/discount";
import { CreateDiscountResponse, GetAllDiscountsResponse, UpdateDiscountResponse } from "../types/response/discount";
import * as discountService from "../services/discount.service";
import * as discountExcelService from "../services/discountExcel.service";
import { sendFileResponse } from "../utils/response";
import { DiscountExcelExportRequest, DiscountExcelImportRequest } from "../types/request/discountExcel";
import { DiscountExcelImportResponse } from "../types/response/discountExcel";
import { DeleteDiscountResponse } from "../types/response/discount";

export const getListDiscounts = catchAsyncErrorWithCode(
  async (req: QueryRequest<GetAllDiscountsBaseRequest>,
    res: Response<GetAllDiscountsResponse>) => {
    const result = await discountService.getAllDiscounts(req);
    res.status(200).json(result);
  }
);

export const createDiscount = catchAsyncErrorWithCode(
  async (req: AuthWithBody<CreateDiscountRequest>,
    res: Response<CreateDiscountResponse>) => {
    const result = await discountService.createDiscount(req);
    res.status(200).json(result);
  }
);

export const updateDiscount = catchAsyncErrorWithCode(
  async (req: AuthWithBody<UpdateDiscountRequest>,
    res: Response<UpdateDiscountResponse>) => {
    const id = req.params.id;
    const result = await discountService.updateDiscount(req, id);
    res.status(200).json(result);
  }
);

export const changeDiscountStatus = catchAsyncErrorWithCode(
  async (req: AuthWithBody<{}>,
    res: Response<CreateDiscountResponse>) => {
    const id = req.params.id;
    const result = await discountService.changeDiscountStatus(req, id);
    res.status(200).json(result);
  }
);

export const deleteDiscount = catchAsyncErrorWithCode(
  async (req: AuthWithBody<{}>,
    res: Response<DeleteDiscountResponse>) => {
    const id = req.params.id;
    const result = await discountService.deleteDiscount(req, id);
    res.status(200).json(result);
  }
);

export const importDiscounts = catchAsyncErrorWithCode(
  async (
    req: AuthWithBody<{ parsedRows: DiscountExcelImportRequest[] }>,
    res: Response<DiscountExcelImportResponse>
  ) => {
    const result = await discountExcelService.importDiscounts(
      req.body.parsedRows,
      req.user.name
    );
    res.status(result.statusCode).json(result);
  },
  "IMPORT_ERROR"
);

export const exportDiscounts = catchAsyncErrorWithCode(
  async (req: BodyRequest<DiscountExcelExportRequest>, res: Response) => {
    const fileData = await discountExcelService.exportDiscountsAndGenerateExcelFile(
      req.body
    );
    sendFileResponse(res, fileData);
  },
  "EXPORT_ERROR"
);

export const downloadDiscountImportTemplate = catchAsyncErrorWithCode(
  async (req: Request, res: Response) => {
    const fileData = await discountExcelService.generateDiscountImportTemplateExcel();
    sendFileResponse(res, fileData);
  },
  "EXPORT_TEMPLATE_ERROR"
);