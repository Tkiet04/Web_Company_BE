import { Router } from "express";
import * as employeePositionController from "../../controllers/employeePosition.controller";
import { checkEntityExists } from "../../middleware/checkEntityExits.middleware";
import { protect } from "../../middleware/auth.middleware";
import {
  validateRequest,
  sanitizeInput,
} from "../../middleware/validation.middleware";
import {
  generalRateLimiter,
} from "../../middleware/rateLimit.middleware";
import {
  securityHeaders,
  validateContentType,
} from "../../middleware/security.middleware";

const router: Router = Router();

// Apply security headers to all routes
router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);

/**
 * @swagger
 * components:
 *   schemas:
 *     EmployeePosition:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: The employee position's unique Snowflake ID.
 *           example: "1738399990833217536"
 *         employeeId:
 *           type: string
 *           description: The employee's unique Snowflake ID.
 *           example: "1738399990833217537"
 *         positionId:
 *           type: string
 *           nullable: true
 *           description: The position's unique Snowflake ID.
 *           example: "1738399990833217538"
 *         departmentId:
 *           type: string
 *           nullable: true
 *           description: The department's unique Snowflake ID.
 *           example: "1738399990833217539"
 *         managerId:
 *           type: string
 *           nullable: true
 *           description: The manager's unique Snowflake ID.
 *           example: "1738399990833217540"
 *         buddyId:
 *           type: string
 *           nullable: true
 *           description: The buddy's unique Snowflake ID.
 *           example: "1738399990833217541"
 *         contractId:
 *           type: string
 *           nullable: true
 *           description: The contract's unique Snowflake ID.
 *           example: "1738399990833217542"
 *         startDate:
 *           type: string
 *           format: date
 *           description: Start date of the position.
 *           example: "2024-01-01"
 *         endDate:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: End date of the position.
 *           example: "2024-12-31"
 *         isProbation:
 *           type: boolean
 *           description: Whether the position is in probation period.
 *           example: false
 *         note:
 *           type: string
 *           nullable: true
 *           description: Additional notes.
 *           example: "Assigned to new project"
 *         status:
 *           type: string
 *           description: Status of the position.
 *           example: "ACT"
 *         createdBy:
 *           type: string
 *           description: Who created this record.
 *           example: "admin"
 *         createdOn:
 *           type: string
 *           format: date-time
 *           description: When this record was created.
 *         modifiedBy:
 *           type: string
 *           nullable: true
 *           description: Who last modified this record.
 *         modifiedOn:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: When this record was last modified.
 *         employee:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *             fullName:
 *               type: string
 *             employeeCode:
 *               type: string
 *         position:
 *           type: object
 *           nullable: true
 *           properties:
 *             id:
 *               type: string
 *             name:
 *               type: string
 *             code:
 *               type: string
 *         department:
 *           type: object
 *           nullable: true
 *           properties:
 *             id:
 *               type: string
 *             name:
 *               type: string
 *             code:
 *               type: string
 */

/**
 * @swagger
 * tags:
 *   name: Employee Positions
 *   description: Employee position management and retrieval
 */

/**
 * @swagger
 * /employee-positions:
 *   post:
 *     summary: Create a new employee position
 *     tags: [Employee Positions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - employeeId
 *               - startDate
 *             properties:
 *               employeeId:
 *                 type: string
 *                 description: Employee's Snowflake ID
 *                 example: "1738399990833217537"
 *               positionId:
 *                 type: string
 *                 description: Position's Snowflake ID
 *                 example: "1738399990833217538"
 *               departmentId:
 *                 type: string
 *                 description: Department's Snowflake ID
 *                 example: "1738399990833217539"
 *               managerId:
 *                 type: string
 *                 description: Manager's Snowflake ID
 *                 example: "1738399990833217540"
 *               buddyId:
 *                 type: string
 *                 description: Buddy's Snowflake ID
 *                 example: "1738399990833217541"
 *               contractId:
 *                 type: string
 *                 description: Contract's Snowflake ID
 *                 example: "1738399990833217542"
 *               startDate:
 *                 type: string
 *                 format: date
 *                 description: Start date
 *                 example: "2024-01-01"
 *               endDate:
 *                 type: string
 *                 format: date
 *                 description: End date
 *                 example: "2024-12-31"
 *               isProbation:
 *                 type: boolean
 *                 description: Is in probation period
 *                 example: false
 *               note:
 *                 type: string
 *                 description: Additional notes
 *                 example: "Assigned to new project"
 *     responses:
 *       '201':
 *         description: Employee position created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EmployeePosition'
 *       '400':
 *         description: Bad request (e.g., invalid data).
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: Employee, position, or department not found.
 *       '409':
 *         description: Duplicate employee position.
 */
router.post(
  "/",
  protect,
  generalRateLimiter,
  validateRequest("createEmployeePosition"),
  checkEntityExists("departments", "departmentId", "Phòng ban"),
  checkEntityExists("employees", "employeeId", "Nhân viên"),
  checkEntityExists("employees", "managerId", "Quản lý"),
  checkEntityExists("positions", "positionId", "Chức danh"),
  checkEntityExists("employee_contract", "contractId", "Hợp đồng"),
  checkEntityExists("employees", "buddyId", "Người hướng dẫn"),
  employeePositionController.createEmployeePosition
);

/**
 * @swagger
 * /employee-positions:
 *   get:
 *     summary: Get all active employees with their positions and departments
 *     description: >
 *       Retrieve a paginated list of active employees (status = ACT) with their current positions and departments.
 *       Results are prioritized by completeness of position/department/start date information (incomplete records first), then sorted by the selected field.
 *     tags: [Employee Positions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: pageNum
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by employee name, code, position title, or department name
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, code, email, phone, createdOn, modifiedOn]
 *           default: createdOn
 *         description: Field to sort by (after completeness score - incomplete records first)
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *       - in: query
 *         name: positionId
 *         schema:
 *           type: string
 *         description: Filter by position ID
 *       - in: query
 *         name: departmentId
 *         schema:
 *           type: string
 *         description: Filter by department ID
 *       - in: query
 *         name: startDateFrom
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by position start date from (YYYY-MM-DD)
 *       - in: query
 *         name: startDateTo
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by position start date to (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Successfully retrieved employees with positions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EmployeePositionResponse'
 *             example:
 *               succeeded: true
 *               message: "Employees with positions retrieved successfully"
 *               statusCode: 200
 *               data:
 *                 - id: "1738399990833217536"
 *                   employeeCode: "EMP001"
 *                   fullName: "John Doe"
 *                   firstName: "John"
 *                   lastName: "Doe"
 *                   email: "john.doe@example.com"
 *                   phone: "0123456789"
 *                   dateOfBirth: "1990-01-01"
 *                   gender: "M"
 *                   status: "ACT"
 *                   createdOn: "2024-01-01T00:00:00Z"
 *                   modifiedOn: "2024-01-01T00:00:00Z"
 *                   position:
 *                     title: "Software Developer"
 *                     code: "DEV001"
 *                   department:
 *                     name: "IT Department"
 *                     code: "IT"
 *                   startDate: "2024-01-01"
 *               pageNum: 1
 *               pageSize: 20
 *               total: 100
 *               totalPages: 5
 *       400:
 *         description: Bad request - Invalid parameters
 *       401:
 *         description: Unauthorized - Authentication required
 *       403:
 *         description: Forbidden - Insufficient permissions
 *       500:
 *         description: Internal server error
 */

router.get(
  "/",
  protect,
  checkEntityExists("positions", "positionId", "Vị trí"),
  checkEntityExists("departments", "departmentId", "Phòng ban"),
  employeePositionController.getListEmployeesWithPositions
);

export default router;