import { Router } from "express";
import * as controller from "../../controllers/function.controller";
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
 *   name: Functions
 *   description: Function management and retrieval
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Function:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: "1750000000000"
 *         name:
 *           type: string
 *           example: "Manage Users"
 *         code:
 *           type: string
 *           example: "USER_MANAGE"
 *         description:
 *           type: string
 *           example: "Function to manage users"
 *         module:
 *           type: string
 *           example: "IDENTITY"
 *         category:
 *           type: string
 *           example: "ADMIN"
 *         pid:
 *           type: string
 *           example: "0"
 *         level:
 *           type: integer
 *           example: 1
 *         status:
 *           type: string
 *           example: "ACT"
 *         createdBy:
 *           type: string
 *           example: "admin"
 *         createdOn:
 *           type: string
 *           format: date-time
 *         modifiedBy:
 *           type: string
 *           example: "admin"
 *         modifiedOn:
 *           type: string
 *           format: date-time
 *
 *     PageResponse:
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
 *             $ref: '#/components/schemas/Function'
 */
/**
 * @swagger
 * /functions:
 *   get:
 *     summary: Get all functions (with pagination, filtering, and sorting)
 *     description: >
 *       Retrieves a list of functions with support for:
 *       - Pagination (`pageNum`, `pageSize`)
 *       - Search by keyword (name)
 *       - Filtering by `module`, `category`, `status`, `level`, and `pid`
 *       - Sorting by fields
 *
 *       ⚠️ Functions with status `'DEL'` (soft-deleted) are excluded by default.
 *     tags: [Functions]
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
 *         description: Keyword to search in function name
 *       - in: query
 *         name: module
 *         schema:
 *           type: string
 *         description: Filter by module name (case-insensitive)
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name (case-insensitive)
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
 *         name: level
 *         schema:
 *           type: integer
 *         description: Filter by function level (e.g., 1, 2, 3)
 *       - in: query
 *         name: pid
 *         schema:
 *           type: string
 *           example: "1750000000000"
 *         description: >
 *           Filter by parent function ID. Use a valid function ID.
 *           To get root-level functions (Pid = null), set pid=null.
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [Name, Code, Module, Category, Status, CreatedOn, ModifiedOn]
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *     responses:
 *       200:
 *         description: Paginated list of functions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PageResponse'
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - insufficient permissions
 *       429:
 *         description: Too many requests - rate limit exceeded
 */
router.get(
  "/",
  protect,
  generalRateLimiter,
  validateRequest("getAllFunctions"),
  controller.getAllFunctions
);

/**
 * @swagger
 * /functions:
 *   post:
 *     summary: Create a new function
 *     tags: [Functions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - code
 *               - module
 *               - category
 *               - level
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Manage Users"
 *               code:
 *                 type: string
 *                 example: "USER_MANAGE"
 *               description:
 *                 type: string
 *                 example: "Function to manage users"
 *               module:
 *                 type: string
 *                 example: "IDENTITY"
 *               category:
 *                 type: string
 *                 example: "ADMIN"
 *               pid:
 *                 type: string
 *                 example: "0"
 *               level:
 *                 type: integer
 *                 example: 1
 *               status:
 *                 type: string
 *                 example: "ACT"
 *     responses:
 *       201:
 *         description: Function created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Function'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Forbidden
 *       429:
 *         description: Too many requests
 */
router.post(
  "/",
  protect,
  strictRateLimiter,
  validateRequest("createFunction"),
  controller.createFunction
);

/**
 * @swagger
 * /functions/{id}:
 *   put:
 *     summary: Update a function
 *     tags: [Functions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Function ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Manage Department
 *               code:
 *                 type: string
 *                 example: DEPT_MANAGE
 *               description:
 *                 type: string
 *                 example: Update logic for managing departments
 *               module:
 *                 type: string
 *                 example: department
 *               category:
 *                 type: string
 *                 example: logic
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE, PENDING]
 *                 example: ACT
 *             required:
 *               - name
 *               - code
 *               - module
 *               - status
 *     responses:
 *       200:
 *         description: Function updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Function'
 *       400:
 *         description: Invalid input or ID format
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Function not found
 *       429:
 *         description: Too many requests
 */
router.put(
  "/:id",
  protect,
  strictRateLimiter,
  validateId,
  validateRequest("updateFunction"),
  controller.updateFunction
);

/**
 * @swagger
 * /functions/{id}:
 *   get:
 *     summary: Get function details
 *     tags: [Functions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Function ID
 *     responses:
 *       200:
 *         description: Function details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Function'
 *       400:
 *         description: Invalid ID format
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Function not found
 */
router.get("/:id", protect, validateId, validateRequest("getFunction"), controller.getFunctionById);

export default router;
