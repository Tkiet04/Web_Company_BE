import { Router } from "express";
import { protect } from "../../middleware/auth.middleware";
import * as discountController from "../../controllers/discount.controller";
import { sanitizeInput, securityHeaders, validateContentType, validateId, validateRequest } from "../../middleware";

import {
  excelSizeLimit,
  uploadSingleExcel,
  validateDiscountExcelContent,
} from "../../middleware/excel.middleware";

const router: Router = Router();


router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);



/**
 * @swagger
 * /discounts:
 *   get:
 *     summary: Get all discounts with pagination and filtering
 *     description: Retrieve a paginated list of discounts with optional search, sorting, and date filtering
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: pageNum
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *         example: 1
 *       - in: query
 *         name: pageSize
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *         example: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term to filter discounts by name, description, discount type, or product information
 *         example: "iPhone"
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, discountType, discountValue, minQuantity, validFrom, validTo, status, createdOn, modifiedOn]
 *           default: createdOn
 *         description: Field to sort by
 *         example: "name"
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *         example: "desc"
 *       - in: query
 *         name: validFrom
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter discounts valid from this date (YYYY-MM-DD format)
 *         example: "2024-01-01"
 *       - in: query
 *         name: validTo 
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter discounts valid until this date (YYYY-MM-DD format)
 *         example: "2024-12-31"
 *       - in: query
 *         name: discountType
 *         schema:
 *           type: string
 *         description: Filter discounts by type. Can be single value (PERCENTAGE, FIXED_AMOUNT) or multiple values separated by commas (PERCENTAGE,FIXED_AMOUNT)
 *         example: "PERCENTAGE"
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter discounts by status. Can be single value (ACT, INA, PND, EXP) or multiple values separated by commas (ACT,INA,PND). ACT=Active, INA=Inactive, PND=Pending, EXP=Expired
 *         example: "ACT"
 *     responses:
 *       200:
 *         description: Discounts retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Discounts retrieved successfully"
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: "123456789"
 *                       name:
 *                         type: string
 *                         example: "Giảm 10% cho iPhone"
 *                       productId:
 *                         type: string
 *                         example: "987654321"
 *                       product:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           productCode:
 *                             type: string
 *                       description:
 *                         type: string
 *                         example: "Áp dụng toàn bộ cửa hàng"
 *                       discountValue:
 *                         type: number
 *                         example: 10
 *                       discountType:
 *                         type: string
 *                         example: "PERCENTAGE"
 *                       minQuantity:
 *                         type: number
 *                         example: 1
 *                       note:
 *                         type: string
 *                         example: "Không áp dụng cho hàng khuyến mãi"
 *                       validFrom:
 *                         type: string
 *                         format: date-time
 *                         example: "2025-01-01T00:00:00.000Z"
 *                       validTo:
 *                         type: string
 *                         format: date-time
 *                         example: "2025-12-31T23:59:59.000Z"
 *                       status:
 *                         type: string
 *                         example: "ACT"
 *                       createdOn:
 *                         type: string
 *                         format: date-time
 *                       createdBy:
 *                         type: string
 *                       modifiedOn:
 *                         type: string
 *                         format: date-time
 *                       modifiedBy:
 *                         type: string
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     pageNum:
 *                       type: number
 *                       example: 1
 *                     pageSize:
 *                       type: number
 *                       example: 10
 *                     total:
 *                       type: number
 *                       example: 25
 *       400:
 *         description: Bad request - Invalid parameters
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get("/", protect, discountController.getListDiscounts);

/**
 * @swagger
 * /discounts:
 *   post:
 *     summary: Create a discount
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Giảm 10% cho iPhone"
 *               productId:
 *                 type: string
 *                 example: "123"
 *               description:
 *                 type: string
 *                 example: "Áp dụng toàn bộ cửa hàng"
 *               discountValue:
 *                 type: number
 *                 example: 10
 *               discountType:
 *                 type: string
 *                 example: "PERCENTAGE"
 *               minQuantity:
 *                 type: number
 *                 example: 1
 *               note:
 *                 type: string
 *                 example: "Không áp dụng cho hàng khuyến mãi"
 *               validFrom:
 *                 type: string
 *                 format: date
 *                 example: "2025-01-01"
 *               validTo:
 *                 type: string
 *                 format: date
 *                 example: "2025-12-31"
 *             required: [name, productId, discountValue, discountType, minQuantity, validFrom]
 *     responses:
 *       201:
 *         description: Discount created successfully
 *       400:
 *         description: Bad request - Invalid body
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Internal server error
 */
router.post("/", 
    protect, 
    validateRequest("createDiscount"), 
    discountController.createDiscount
);

/**
 * @swagger
 * /discounts/{id}:
 *   put:
 *     summary: Update a discount
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Discount ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               productId:
 *                 type: string
 *               description:
 *                 type: string
 *               discountValue:
 *                 type: number
 *               discountType:
 *                 type: string
 *               minQuantity:
 *                 type: number
 *               note:
 *                 type: string
 *               validFrom:
 *                 type: string
 *                 format: date
 *               validTo:
 *                 type: string
 *                 format: date
 *               modifiedBy:
 *                 type: string
 *             required: [name, productId, discountValue, discountType, minQuantity, validFrom, modifiedBy]
 *     responses:
 *       200:
 *         description: Discount updated successfully
 *       400:
 *         description: Bad request - Invalid body
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Discount not found
 *       500:
 *         description: Internal server error
 */

router.put(
    "/:id", 
    protect, 
    validateId,
    validateRequest("createDiscount"),
    discountController.updateDiscount
);

/**
 * @swagger
 * /discounts/{id}/status:
 *   patch:
 *     summary: Toggle discount status
 *     description: Toggle discount status automatically (PENDING→ACTIVE, ACTIVE↔INACTIVE)
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Discount ID
 *     responses:
 *       200:
 *         description: Discount status changed successfully
 *       400:
 *         description: Bad request - Invalid status
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Discount not found
 *       500:
 *         description: Internal server error
 */
router.patch(
    "/:id/status",
    protect,
    validateId,
    discountController.changeDiscountStatus
);

/**
 * @swagger
 * /discounts/{id}:
 *   delete:
 *     summary: Delete a discount
 *     description: Delete a discount (soft delete). Cannot delete Active discounts that have been used
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Discount ID
 *     responses:
 *       200:
 *         description: Discount deleted successfully
 *       400:
 *         description: Bad request - Cannot delete used Active discount
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Discount not found
 *       500:
 *         description: Internal server error
 */
router.delete(
    "/:id",
    protect,
    validateId,
    discountController.deleteDiscount
);

/**
 * @swagger
 * /discounts/import:
 *   post:
 *     summary: Import discounts from Excel file
 *     description: Import discounts data from Excel file (.xlsx, .xlsm, .csv) with validation and duplicate checking
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: file
 *                 format: binary
 *                 description: Excel file (.xlsx, .xlsm, .csv) containing discount data
 *                 example: "discount_import.xlsx" 
 *     responses:
 *       '200':
 *         description: Import completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Import thành công: 2 chiết khấu đã được thêm"
 *                 data:
 *                   type: object
 *                   properties:
 *                     results:
 *                       type: array
 *                       description: Detailed results for each imported row
 *                       items:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *                           productCode:
 *                             type: string
 *                           description:
 *                             type: string
 *                           discountValue:
 *                             type: number
 *                           discountType:
 *                             type: string
 *                           minQuantity:
 *                             type: number
 *                           note:
 *                             type: string
 *                           validFrom:
 *                             type: string
 *                           validTo:
 *                             type: string
 *                           createdBy:
 *                             type: string
 *                           success:
 *                             type: boolean
 *                           row:
 *                             type: number
 *                           errors:
 *                             type: array
 *                             items:
 *                               type: string
 *                     summary:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: number
 *                           description: Total number of rows processed
 *                         success:
 *                           type: number
 *                           description: Number of successfully imported rows
 *                         failure:
 *                           type: number
 *                           description: Number of failed rows
 *             example:
 *               success: true
 *               message: "Import thành công: 2 chiết khấu đã được thêm"
 *               data:
 *                 results:
 *                   - name: "Chiết khấu mùa hè"
 *                     productCode: "PROD001"
 *                     description: "Chiết khấu đặc biệt cho mùa hè"
 *                     discountValue: 15
 *                     discountType: "PERCENTAGE"
 *                     minQuantity: 5
 *                     note: "Áp dụng cho đơn hàng từ 5 sản phẩm"
 *                     validFrom: "2024-06-01T00:00:00.000Z"
 *                     validTo: "2024-08-31T23:59:59.000Z"
 *                     createdBy: "admin"
 *                     success: true
 *                     row: 1
 *                     errors: []
 *                   - name: "Chiết khấu sinh nhật"
 *                     productCode: "PROD002"
 *                     description: "Chiết khấu sinh nhật khách hàng"
 *                     discountValue: 20
 *                     discountType: "PERCENTAGE"
 *                     minQuantity: 1
 *                     note: "Áp dụng trong tháng sinh nhật"
 *                     validFrom: "2024-01-01T00:00:00.000Z"
 *                     validTo: "2024-12-31T23:59:59.000Z"
 *                     createdBy: "admin"
 *                     success: true
 *                     row: 2
 *                     errors: []
 *                 summary:
 *                   total: 2
 *                   success: 2
 *                   failure: 0
 *       '400':
 *         description: Bad request - validation errors
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Validation failed"
 *                 errors:
 *                   type: object
 *                   additionalProperties:
 *                     type: array
 *                     items:
 *                       type: string
 *             example:
 *               success: false
 *               message: "Validation failed"
 *               errors:
 *                 name: ["Tên chiết khấu không được để trống"]
 *                 productCode: ["Mã sản phẩm không được để trống"]
 *                 discountValue: ["Chiết khấu phải lớn hơn 0"]
 *       '401':
 *         description: Unauthorized - authentication required
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Import thất bại: 1 lỗi xảy ra"
 *                 data:
 *                   type: object
 *                   properties:
 *                     results:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           success:
 *                             type: boolean
 *                           row:
 *                             type: number
 *                           errors:
 *                             type: array
 *                             items:
 *                               type: string
 *                     summary:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: number
 *                         success:
 *                           type: number
 *                         failure:
 *                           type: number
 *             example:
 *               success: false
 *               message: "Import thất bại: 1 lỗi xảy ra"
 *               data:
 *                 results:
 *                   - name: "Chiết khấu mùa hè"
 *                     productCode: "PROD001"
 *                     success: false
 *                     row: 1
 *                     errors: ["Sản phẩm với mã \"PROD001\" không tồn tại"]
 *                 summary:
 *                   total: 1
 *                   success: 0
 *                   failure: 1
 */
router.post(
    "/import",
    protect,
    excelSizeLimit,
    uploadSingleExcel,
    validateDiscountExcelContent,
    discountController.importDiscounts
);

/**
 * @swagger
 * /discounts/export:
 *   post:
 *     summary: Export discounts to Excel file
 *     description: Export discounts data to Excel file (.xlsx, .xlsm, .csv) with custom columns and filters
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               format:
 *                 type: string
 *                 enum: [xlsx, xlsm, csv]
 *                 default: xlsx
 *                 description: Export file format
 *               withHeader:
 *                 type: boolean
 *                 default: true
 *                 description: Include column headers in export
 *               columns:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [id, name, productCode, description, discountValue, discountType, minQuantity, note, validFrom, validTo, createdOn, createdBy, modifiedOn, modifiedBy]
 *                 description: Columns to include in export
 *                 example: ["id", "name", "productCode", "discountValue", "discountType"]
 *               filters:
 *                 type: object
 *                 properties:
 *                   pageNum:
 *                     type: integer
 *                     minimum: 1
 *                     default: 1
 *                     description: Page number for pagination
 *                   pageSize:
 *                     type: integer
 *                     minimum: 1
 *                     maximum: 10000
 *                     default: 10000
 *                     description: Number of records per page
 *                   sortBy:
 *                     type: string
 *                     enum: [id, name, discountValue, discountType, minQuantity, validFrom, validTo, createdOn, modifiedOn]
 *                     description: Field to sort by
 *                   sortDirection:
 *                     type: string
 *                     enum: [asc, desc]
 *                     default: desc
 *                     description: Sort direction
 *                   search:
 *                     type: string
 *                     description: Search term for discount name
 *                   status:
 *                     type: string
 *                     description: Filter by status. Can be single value (ACT, INA, PND, EXP) or multiple values separated by commas (ACT,INA,PND). ACT=Active, INA=Inactive, PND=Pending, EXP=Expired
 *             example:
 *               format: "xlsx"
 *               withHeader: true
 *               columns: ["id", "name", "productId", "discountValue", "discountType", "minQuantity", "validFrom", "validTo"]
 *               filters:
 *                 pageNum: 1
 *                 pageSize: 1000
 *                 sortBy: "createdOn"
 *                 sortDirection: "desc"
 *                 search: "chiết khấu"
 *                 status: "ACT"
 *     responses:
 *       '200':
 *         description: Excel file download successful
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *           application/vnd.ms-excel:
 *             schema:
 *               type: string
 *               format: binary
 *           text/csv:
 *             schema:
 *               type: string
 *               format: binary
 *         headers:
 *           Content-Disposition:
 *             description: File attachment header
 *             schema:
 *               type: string
 *               example: "attachment; filename=discounts_20250101.xlsx"
 *       '400':
 *         description: Bad request - Invalid parameters
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Invalid columns or filters"
 *       '401':
 *         description: Unauthorized - Authentication required
 *       '403':
 *         description: Forbidden - Insufficient permissions
 *       '500':
 *         description: Internal server error
 */
router.post(
    "/export",
    protect,
    discountController.exportDiscounts
);

/**
 * @swagger
 * /discounts/excel/template:
 *   get:
 *     summary: Download the Excel template for discount import
 *     tags: [Discounts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Excel template file download.
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       '401':
 *         description: Not authorized.
 *       '403':
 *         description: Admin access required.
 */
router.get(
  "/excel/template",
  protect,
  discountController.downloadDiscountImportTemplate
);

export default router;