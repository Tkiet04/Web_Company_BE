import { AppError } from "../utils/AppError";
import { ExportFileResult } from "../types/response/productExcel";
import { exportFile } from "../utils/excel/excel.utils";
import { ExcelMapper } from "../utils/excel/excelMapper";
import { ProductImportRow, ProductImportResult, ProductExcelImportRequest } from "../types/request/productExcel";
import { ProductExcelImportSummary } from "../types/response/productExcel";
import { ResponseHelper } from "../utils/response";
import { DEFAULT_PRODUCT_THUMBNAIL_URL } from "../constant";
import * as productDb from "../db/product.db-prisma";
import * as productPriceDb from "../db/productPrice.db-prisma";
import * as productVariantDb from "../db/productVariant.db-prisma";

function parseBigIntArrayFromCsv(csv?: string): bigint[] | undefined {
  if (!csv) return undefined;
  const parts = String(csv)
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (parts.length === 0) return undefined;
  return parts.map((p) => BigInt(p));
}

function parseNumberArrayFromCsv(csv?: string): number[] | undefined {
  if (!csv) return undefined;
  const parts = String(csv)
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (parts.length === 0) return undefined;
  return parts.map((p) => Number(p));
}

function parseImageUrls(input?: string): string[] | undefined {
  if (!input) return undefined;
  const trimmed = String(input).trim();
  if (!trimmed) return undefined;
  // If already in brace format { url } { url }
  const braceRegex = /\{\s*([^}]+?)\s*\}/g;
  const braceMatches: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = braceRegex.exec(trimmed)) !== null) {
    const url = (m[1] || '').trim();
    if (url) braceMatches.push(url);
  }
  if (braceMatches.length > 0) return braceMatches;
  const parts = trimmed.split(/;|,/).map(s => s.trim()).filter(Boolean);
  return parts.length ? parts : undefined;
}

export async function importProducts(rows: ProductExcelImportRequest[], createdBy: string) {
  if (!rows || rows.length === 0) {
    throw new AppError("Không có dữ liệu để import", 400);
  }

  const results: ProductImportResult[] = new Array(rows.length);

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    
    try {
      // Validate required fields - these fields cannot be empty
      const validationErrors: string[] = [];
      
      if (!row.name || !row.name.trim()) {
        validationErrors.push("'Tên sản phẩm' không được để trống");
      }
      if (!row.productCode || !row.productCode.trim()) {
        validationErrors.push("'Mã sản phẩm' không được để trống");
      }
      if (!row.categoryIds || !row.categoryIds.trim()) {
        validationErrors.push("'Phân loại ngành hàng' không được để trống");
      }
      if (!row.uom || !row.uom.trim()) {
        validationErrors.push("'Đơn vị tính' không được để trống");
      }

      if (validationErrors.length > 0) {
        results[i] = {
          ...row,
          success: false,
          row: i + 1,
          errors: validationErrors
        };
        continue;
      }

      // Check for duplicates
      const duplicateErrors: string[] = [];
      if (row.productCode) {
        const existed = await productDb.findByProductCode(row.productCode);
        if (existed) duplicateErrors.push(`Mã sản phẩm ${row.productCode} đã tồn tại`);
      }
      if (row.sku) {
        const existed = await productDb.findBySKU(row.sku);
        if (existed) duplicateErrors.push(`SKU ${row.sku} đã tồn tại`);
      }
      if (row.barcode) {
        const existed = await productDb.findByBarcode(row.barcode);
        if (existed) duplicateErrors.push(`Barcode ${row.barcode} đã tồn tại`);
      }

      if (duplicateErrors.length > 0) {
        results[i] = {
          ...row,
          success: false,
          row: i + 1,
          errors: duplicateErrors
        };
        continue;
      }

      const created = await productDb.createProduct({
        productCode: row.productCode,
        productType: row.productType,
        categoryId: parseBigIntArrayFromCsv(row.categoryIds),
        childrenIds: parseBigIntArrayFromCsv(row.childrenIds),
        childrenQuantities: parseNumberArrayFromCsv(row.childrenQuantities),
        name: row.name || '',
        description: row.description,
        sku: row.sku,
        barcode: row.barcode,
        uom: row.uom,
        note: row.note,
        createdBy,
        status: row.status,
      });

      const productId = (created as any).Id?.toString() || (created as any).id;

      if ((row.thumbnailUrl && String(row.thumbnailUrl).trim()) || (row.imageUrls && String(row.imageUrls).trim())) {
        const images = parseImageUrls(row.imageUrls);
        const thumbnail = String(row.thumbnailUrl || '').trim() || (images && images[0]) || undefined;
        await productDb.upsertProductImages({
          productId: BigInt(productId),
          thumbnailUrl: thumbnail,
          imageUrls: images,
          actor: createdBy,
        });
      }

      // Handle JSON-based prices
      if (row.prices && String(row.prices).trim()) {
        try {
          const prices = JSON.parse(String(row.prices));
          if (Array.isArray(prices)) {
            for (const price of prices) {
              await productPriceDb.createProductPrice({
                ProductId: productId,
                Name: row.name || '',
                Category: '',
                ApplyOn: price.appliedOn ? new Date(price.appliedOn) : new Date(),
                Currency: price.currency || 'VND',
                ApplyFor: price.applyFor || 'DEFAULT',
                UnitPriceBT: Number(price.unitPriceBT || 0),
                UnitPriceAT: Number(price.unitPriceAT || 0),
                TaxAmt: Number(price.taxAmt || 0),
                TaxRate: Number(price.taxRate || 0),
                Note: price.note || '',
                Status: price.status || 'ACT',
                CreatedOn: new Date(),
                CreatedBy: createdBy,
              });
            }
          }
        } catch (e) {
          // ignore malformed JSON for prices and continue
        }
      }

      // Handle JSON-based variants
      if (row.variants && String(row.variants).trim()) {
        try {
          const variants = JSON.parse(String(row.variants));
          if (Array.isArray(variants)) {
            for (const v of variants) {
              if (v?.attribute && v?.value) {
                await productVariantDb.create({
                  productId,
                  attribute: String(v.attribute),
                  value: String(v.value),
                  note: v.note ? String(v.note) : undefined,
                  status: v.status ? String(v.status) : 'ACT',
                  createdBy,
                });
              }
            }
          }
        } catch (e) {
          // ignore malformed JSON for variants and continue
        }
      }

      results[i] = {
        ...row,
        success: true,
        row: i + 1,
        errors: [],
        id: productId
      };
    } catch (err: any) {
      results[i] = {
        ...row,
        success: false,
        row: i + 1,
        errors: [err?.message || "Import lỗi"]
      };
    }
  }

  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success).length;
  const totalCount = results.length;

  const summary: ProductExcelImportSummary = {
    total: totalCount,
    success: successCount,
    failure: failureCount
  };

  const message = successCount === totalCount 
    ? `Import thành công: ${successCount} sản phẩm đã được thêm`
    : successCount === 0 
    ? `Import thất bại: ${failureCount} lỗi xảy ra`
    : `Import một phần thành công: ${successCount} thành công, ${failureCount} thất bại`;

  return ResponseHelper.success(
    {
      results,
      summary,
    },
    message
  );
}

export async function exportProducts(format: 'xlsx' | 'xlsm' | 'csv' = 'xlsx'): Promise<ExportFileResult> {
  const { data } = await productDb.findAllProducts({ pageNum: 1, pageSize: 100000 });
  const columns = [
    'id','productCode','productType','name','description','sku','barcode','uom','categoryIds','childrenIds','childrenQuantities','thumbnailUrl','imageUrls','note','status','createdOn','createdBy','modifiedOn','modifiedBy','prices','variants'
  ];

  const headers = ExcelMapper.getProductColumnHeaders();

  const normalized = await Promise.all(data.map(async (p: any) => {
    // Get full prices/variants arrays and stringify to JSON
    const prices = await productPriceDb.getProductPricesByProductId(p.id);
    const variants = await productVariantDb.getProductVariantsByProductId(p.id);

    const pricesJson = prices.length > 0 ? JSON.stringify(prices.map(price => ({
      appliedOn: price.ApplyOn,
      unitPriceBT: price.UnitPriceBT,
      taxAmt: price.TaxAmt,
      taxRate: price.TaxRate,
      unitPriceAT: price.UnitPriceAT,
      currency: price.Currency,
      applyFor: price.ApplyFor,
      note: price.Note,
      status: price.Status
    }))) : '';

    const variantsJson = variants.length > 0 ? JSON.stringify(variants.map(v => ({
      attribute: v.attribute,
      value: v.value,
      note: v.note,
      status: v.status
    }))) : '';

    return {
      id: p.id,
      productCode: p.productCode,
      productType: p.productType,
      name: p.name,
      description: p.description,
      sku: p.sku,
      barcode: p.barcode,
      uom: p.uom,
      categoryIds: Array.isArray(p.categoryId) ? p.categoryId.map((x:any)=>x.toString()).join(',') : '',
      childrenIds: Array.isArray(p.childrenIds) ? p.childrenIds.map((x:any)=>x.toString()).join(',') : '',
      childrenQuantities: Array.isArray(p.childrenQuantities) ? p.childrenQuantities.join(',') : '',
      thumbnailUrl: p.thumbnailUrl || (Array.isArray(p.imageUrls) && p.imageUrls.length > 0 ? p.imageUrls[0] : DEFAULT_PRODUCT_THUMBNAIL_URL),
      imageUrls: Array.isArray(p.imageUrls) ? p.imageUrls.join(';') : '',
      note: p.note,
      status: p.status,
      createdOn: p.createdOn,
      createdBy: p.createdBy,
      modifiedOn: p.modifiedOn,
      modifiedBy: p.modifiedBy,
      prices: pricesJson,
      variants: variantsJson,
    };
  }));

  return exportFile(format as any, normalized, columns, headers, 'product', 'Products', true);
}


