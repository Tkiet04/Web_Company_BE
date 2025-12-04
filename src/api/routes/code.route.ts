import { Router } from "express";
import * as controller from "../../controllers/code.controller";
import {
  securityHeaders,
  validateContentType,
  sanitizeInput,
  protect,
  generalRateLimiter,
  validateRequest,
  strictRateLimiter,
  validateId,
} from "../../middleware";

const router: Router = Router();
router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);

/**
 * @swagger
 * tags:
 *   name: Codes
 *   description: Code management and retrieval
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Code:
 *       type: object
 *       properties:
 *         Id:
 *           type: string
 *           example: "1750000000000"
 *         Code:
 *           type: string
 *           example: "ACTIVE"
 *         CodeTypeId:
 *           type: string
 *           example: "1750000000001"
 *         Value:
 *           type: string
 *           example: "Active Status"
 *         Description:
 *           type: string
 *           example: "Code for active status"
 *         Status:
 *           type: string
 *           example: "ACT"
 *         CreatedOn:
 *           type: string
 *           format: date-time
 *         CreatedBy:
 *           type: string
 *           example: "admin"
 *         CanDelete:
 *           type: boolean
 *           example: true
 *         CanEdit:
 *           type: boolean
 *           example: true
 *         DisplayAs:
 *           type: string
 *           example: "Active"
 *         PId:
 *           type: string
 *           example: null
 *         ValueType:
 *           type: string
 *           example: "STRING"
 *         Sequence:
 *           type: integer
 *           example: 1
 *
 *     CodePageResponse:
 *       type: object
 *       properties:
 *         pageNum:
 *           type: integer
 *         pageSize:
 *           type: integer
 *         total:
 *           type: integer
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Code'
 */

/**
 * @swagger
 * /codes/by-type:
 *   get:
 *     summary: Get codes by type name
 *     description: Retrieves all codes for a specific code type, ordered by sequence
 *     tags: [Codes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *         description: Code type name
 *         example: "STATUS"
 *     responses:
 *       200:
 *         description: List of codes for the specified type
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Code'
 *       404:
 *         description: Code type not found
 *       401:
 *         description: Unauthorized
 */
router.get(
  "/by-type",
  protect,
  validateRequest("getCodesByType"),
  controller.getCodesByType
);

/**
 * @swagger
 * /codes:
 *   get:
 *     summary: Get all codes (with pagination, filtering, and sorting)
 *     description: >
 *       Retrieves a list of codes with support for:
 *       - Pagination (`pageNum`, `pageSize`)
 *       - Search by keyword (Code, Value, Description)
 *       - Filtering by `codeTypeId`, `status`
 *       - Sorting by fields
 *
 *       ⚠️ Codes with status `'DEL'` (soft-deleted) are excluded by default.
 *     tags: [Codes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: pageNum
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number (starts from 1)
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Keyword to search in Code, Value, or Description
 *       - in: query
 *         name: codeTypeId
 *         schema:
 *           type: string
 *         description: Filter by code type ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           example: ACT,PND,BAN
 *         description: >
 *           Comma-separated list of statuses to include.
 *           Valid values: `ACT`, `INA`, `BAN`, `PND`, `EXP`, `REV`.
 *           `DEL` is excluded by default even if included here.
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [Code, Value, Status, CreatedOn, Sequence]
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Sort direction
 *     responses:
 *       200:
 *         description: Paginated list of codes
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CodePageResponse'
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       429:
 *         description: Too many requests - rate limit exceeded
 */
router.get("/", protect, generalRateLimiter, controller.getAllCodes);

/**
 * @swagger
 * /codes:
 *   post:
 *     summary: Create a new code
 *     tags: [Codes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - Code
 *               - CodeTypeId
 *             properties:
 *               Code:
 *                 type: string
 *                 example: "ACTIVE"
 *               CodeTypeId:
 *                 type: string
 *                 example: "1750000000001"
 *               Value:
 *                 type: string
 *                 example: "Active Status"
 *               Description:
 *                 type: string
 *                 example: "Code for active status"
 *               Status:
 *                 type: string
 *                 example: "ACT"
 *               CanDelete:
 *                 type: boolean
 *                 example: true
 *               CanEdit:
 *                 type: boolean
 *                 example: true
 *               DisplayAs:
 *                 type: string
 *                 example: "Active"
 *               PId:
 *                 type: string
 *                 example: null
 *               ValueType:
 *                 type: string
 *                 example: "STRING"
 *               Sequence:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Code created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Code'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Not authorized
 *       409:
 *         description: Code already exists
 *       429:
 *         description: Too many requests
 */
router.post(
  "/",
  protect,
  strictRateLimiter,
  validateRequest("createCode"),
  controller.createCode
);

/**
 * @swagger
 * /codes/{id}:
 *   put:
 *     summary: Update a code
 *     tags: [Codes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Code ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Code:
 *                 type: string
 *                 example: "INACTIVE"
 *               Value:
 *                 type: string
 *                 example: "Inactive Status"
 *               Description:
 *                 type: string
 *                 example: "Code for inactive status"
 *               Status:
 *                 type: string
 *                 example: "ACT"
 *               CanDelete:
 *                 type: boolean
 *                 example: true
 *               CanEdit:
 *                 type: boolean
 *                 example: true
 *               DisplayAs:
 *                 type: string
 *                 example: "Inactive"
 *               PId:
 *                 type: string
 *                 example: null
 *               ValueType:
 *                 type: string
 *                 example: "STRING"
 *               Sequence:
 *                 type: integer
 *                 example: 2
 *     responses:
 *       200:
 *         description: Code updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Code'
 *       400:
 *         description: Invalid input or ID format
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Code cannot be edited
 *       404:
 *         description: Code not found
 *       409:
 *         description: Code already exists
 *       429:
 *         description: Too many requests
 */
router.put(
  "/:id",
  protect,
  validateId,
  validateRequest("updateCode"),
  controller.updateCode
);

/**
 * @swagger
 * /codes/{id}:
 *   delete:
 *     summary: Delete a code (soft delete)
 *     tags: [Codes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Code ID
 *     responses:
 *       200:
 *         description: Code deleted successfully
 *       400:
 *         description: Invalid ID format
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Code cannot be deleted
 *       404:
 *         description: Code not found
 *       429:
 *         description: Too many requests
 */
router.delete("/:id", protect, validateId, controller.deleteCode);
export default router;
