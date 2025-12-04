import { Router } from "express";
import * as employeeController from "../../controllers/employee.controller";
import * as employeeExcelController from "../../controllers/employeeExcel.controller";
import { protect } from "../../middleware/auth.middleware";
import {
  validateRequest,
  validateId,
  sanitizeInput,
} from "../../middleware/validation.middleware";
import {
  generalRateLimiter,
} from "../../middleware/rateLimit.middleware";
import {
  securityHeaders,
  validateContentType,
} from "../../middleware/security.middleware";
import { uploadSingleExcel, excelSizeLimit } from "../../middleware/excel.middleware";

const router: Router = Router();

router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);

/**
 * @swagger
 * components:
 *   schemas:
 *     Employee:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: The employee's unique Snowflake ID.
 *           example: "1738399990833217536"
 *         userId:
 *           type: string
 *           nullable: true
 *           description: The employee's associated user ID.
 *           example: "1738399990833217537"
 *         userName:
 *           type: string
 *           nullable: true
 *           description: The employee's username.
 *           example: "john.doe"
 *         employeeCode:
 *           type: string
 *           description: The employee's unique code.
 *           example: "EMP001"
 *         firstName:
 *           type: string
 *           description: The employee's first name.
 *           example: "John"
 *         lastName:
 *           type: string
 *           description: The employee's last name.
 *           example: "Doe"
 *         fullName:
 *           type: string
 *           nullable: true
 *           description: The employee's full name.
 *           example: "John Doe"
 *         dateOfBirth:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: The employee's date of birth.
 *           example: "1990-01-01"
 *         gender:
 *           type: string
 *           nullable: true
 *           description: The employee's gender.
 *           example: "Male"
 *         nationalId:
 *           type: string
 *           nullable: true
 *           description: The employee's national ID.
 *           example: "123456789"
 *         address:
 *           type: string
 *           nullable: true
 *           description: The employee's address.
 *           example: "123 Main St, City, Country"
 *         phone:
 *           type: string
 *           nullable: true
 *           description: The employee's phone number.
 *           example: "+1234567890"
 *         email:
 *           type: string
 *           nullable: true
 *           description: The employee's email address.
 *           example: "john.doe@company.com"
 *         maritalStatus:
 *           type: string
 *           nullable: true
 *           description: The employee's marital status.
 *           example: "SINGLE"
 *         status:
 *           type: string
 *           description: The employee's status.
 *           example: "ACT"
 *         createdBy:
 *           type: string
 *           description: Who created the employee record.
 *           example: "admin"
 *         createdOn:
 *           type: string
 *           format: date-time
 *           description: When the employee record was created.
 *           example: "2025-01-01T00:00:00.000Z"
 *         modifiedBy:
 *           type: string
 *           nullable: true
 *           description: Who last modified the employee record.
 *           example: "admin"
 *         modifiedOn:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: When the employee record was last modified.
 *           example: "2025-01-02T00:00:00.000Z"
 *     EmployeeImportError:
 *       type: object
 *       properties:
 *         row:
 *           type: number
 *           description: Row number in Excel file (1-based)
 *           example: 3
 *         data:
 *           type: object
 *           description: The data from the failed row
 *           properties:
 *             employeeCode:
 *               type: string
 *               example: "EMP003"
 *             firstName:
 *               type: string
 *               example: "John"
 *             lastName:
 *               type: string
 *               example: "Doe"
 *             dateOfBirth:
 *               type: string
 *               description: Supported formats - DD/MM/YYYY, YYYY-MM-DD, DD-MM-YYYY
 *               example: "15/06/1985"
 *             email:
 *               type: string
 *               example: "invalid-email"
 *             maritalStatus:
 *               type: string
 *               enum: [S, M, D, W]
 *               description: S=Single, M=Married, D=Divorced, W=Widowed
 *               example: "S"
 *         errors:
 *           type: array
 *           description: List of validation errors for this row
 *           items:
 *             type: string
 *           example: ["Ngày sinh không đúng định dạng (DD/MM/YYYY hoặc YYYY-MM-DD)", "Mã nhân viên đã tồn tại"]
 */

/**
 * @swagger
 * tags:
 *   name: Employees
 *   description: Employee management and retrieval
 */

/**
 * @swagger
 * /employees:
 *   post:
 *     summary: Create a new employee
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - employeeCode
 *               - firstName
 *               - lastName
 *             properties:
 *               userId:
 *                 type: string
 *                 description: Associated user ID
 *                 example: "1738399990833217537"
 *               userName:
 *                 type: string
 *                 description: Username
 *                 example: "john.doe"
 *               employeeCode:
 *                 type: string
 *                 description: Unique employee code
 *                 example: "EMP001"
 *               firstName:
 *                 type: string
 *                 description: First name
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 description: Last name
 *                 example: "Doe"
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 description: Date of birth
 *                 example: "1990-01-01"
 *               gender:
 *                 type: string
 *                 enum: [Male, Female, Other]
 *                 description: Gender
 *                 example: "Male"
 *               nationalId:
 *                 type: string
 *                 description: National ID number
 *                 example: "123456789"
 *               address:
 *                 type: string
 *                 description: Home address
 *                 example: "123 Main St, City, Country"
 *               phone:
 *                 type: string
 *                 description: Phone number
 *                 example: "+1234567890"
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address
 *                 example: "john.doe@company.com"
 *               maritalStatus:
 *                 type: string
 *                 enum: [SINGLE, MARRIED, DIVORCED, WIDOWED]
 *                 description: Marital status
 *                 example: "SINGLE"
 *     responses:
 *       '201':
 *         description: Employee created successfully.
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
 *                   example: Employee created successfully
 *                 data:
 *                   $ref: '#/components/schemas/Employee'
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       '400':
 *         description: Bad request (validation error).
 *       '401':
 *         description: Not authorized.
 *       '409':
 *         description: Conflict (duplicate employee code, email, phone, or national ID).
 *       '429':
 *         description: Too many requests.
 */
router.post(
  "/",
  protect,
  validateRequest("createEmployee"),
  employeeController.createEmployee
);

/**
 * @swagger
 * /employees/{id}:
 *   put:
 *     summary: Update an employee by ID
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The employee's unique Snowflake ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userId:
 *                 type: string
 *                 description: Associated user ID
 *                 example: "1738399990833217537"
 *               userName:
 *                 type: string
 *                 description: Username
 *                 example: "john.doe"
 *               firstName:
 *                 type: string
 *                 description: First name
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 description: Last name
 *                 example: "Doe"
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 description: Date of birth
 *                 example: "1990-01-01"
 *               gender:
 *                 type: string
 *                 enum: [Male, Female, Other]
 *                 description: Gender
 *                 example: "Male"
 *               nationalId:
 *                 type: string
 *                 description: National ID number
 *                 example: "123456789"
 *               address:
 *                 type: string
 *                 description: Home address
 *                 example: "123 Main St, City, Country"
 *               phone:
 *                 type: string
 *                 description: Phone number
 *                 example: "+1234567890"
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address
 *                 example: "john.doe@company.com"
 *               maritalStatus:
 *                 type: string
 *                 enum: [SINGLE, MARRIED, DIVORCED, WIDOWED]
 *                 description: Marital status
 *                 example: "SINGLE"
 *     responses:
 *       '200':
 *         description: Employee updated successfully.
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
 *                   example: Employee updated successfully
 *                 data:
 *                   $ref: '#/components/schemas/Employee'
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       '400':
 *         description: Bad request (validation error).
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: Employee not found.
 *       '409':
 *         description: Conflict (duplicate email, phone, or national ID).
 *       '429':
 *         description: Too many requests.
 */
router.put(
  "/:id",
  protect,
  generalRateLimiter,
  validateId,
  validateRequest("updateEmployee"),
  employeeController.updateEmployee
);

/**
 * @swagger
 * /employees/{id}:
 *   delete:
 *     summary: Delete an employee by ID
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The employee's unique Snowflake ID
 *     responses:
 *       '200':
 *         description: Employee deleted successfully.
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
 *                   example: Employee deleted successfully
 *                 data:
 *                   type: null
 *                   example: null
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: Employee not found.
 *       '429':
 *         description: Too many requests.
 */
router.delete(
  "/:id",
  protect,
  generalRateLimiter,
  validateId,
  employeeController.deleteEmployee
);

/**
 * @swagger
 * /employees:
 *   get:
 *     summary: Retrieve a paginated list of employees with search and sorting
 *     tags: [Employees]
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
 *           default: 10
 *         description: Number of employees per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term to filter employees by code, name, email, or phone
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdOn, modifiedOn, employeeCode, firstName, lastName, fullName, email, phone]
 *           default: createdOn
 *         description: Field to sort by
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by status (comma-separated for multiple statuses)
 *     responses:
 *       '200':
 *         description: Employees retrieved successfully.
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
 *                   example: Employees retrieved successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Employee'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     pageNum:
 *                       type: integer
 *                       example: 1
 *                     pageSize:
 *                       type: integer
 *                       example: 10
 *                     total:
 *                       type: integer
 *                       example: 100
 *                     totalPages:
 *                       type: integer
 *                       example: 10
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       '401':
 *         description: Not authorized, token failed or not provided.
 *       '429':
 *         description: Too many requests.
 */
router.get(
  "/",
  protect,
  generalRateLimiter,
  validateRequest("findAllEmployee"),
  employeeController.getAllEmployees
);

/**
 * @swagger
 * /employees/linked-user-ids:
 *   get:
 *     summary: Get all linked employee user IDs
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     description: Returns a list of user IDs that are already linked to employees
 *     responses:
 *       '200':
 *         description: Linked user IDs retrieved successfully.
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
 *                   example: Lấy danh sách ID tài khoản đã liên kết thành công
 *                 data:
 *                   type: array
 *                   items:
 *                     type: string
 *                   example: ["1738399990833217537", "1738399990833217538"]
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       '401':
 *         description: Not authorized.
 *       '429':
 *         description: Too many requests.
 */
router.get(
  "/linked-user-ids",
  protect,
  generalRateLimiter,
  employeeController.getLinkedEmployeeUserIds
);

/**
 * @swagger
 * /employees/{id}:
 *   get:
 *     summary: Retrieve a single employee by ID
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The employee's unique Snowflake ID
 *     responses:
 *       '200':
 *         description: Employee retrieved successfully.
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
 *                   example: Employee retrieved successfully
 *                 data:
 *                   $ref: '#/components/schemas/Employee'
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       '401':
 *         description: Not authorized, token failed or not provided.
 *       '404':
 *         description: Employee not found.
 *       '429':
 *         description: Too many requests.
 */
router.get(
  "/:id",
  protect,
  generalRateLimiter,
  validateId,
  employeeController.getEmployeeById
);

// Excel routes
/**
 * @swagger
 * /employees/excel/export:
 *   get:
 *     tags: [Employees]
 *     summary: Export employees to Excel file
 *     description: Export employee data to Excel file with customizable filters and columns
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
 *           minimum: 10
 *           maximum: 1000
 *           default: 100
 *         description: Number of employees per page (10-1000)
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term to filter employees
 *       - in: query
 *         name: searchBy
 *         schema:
 *           type: string
 *           enum: [employeeCode, firstName, lastName, fullName, email, phone]
 *           default: employeeCode
 *         description: Field to search by
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdOn, modifiedOn, employeeCode, firstName, lastName, fullName, email, phone]
 *           default: createdOn
 *         description: Field to sort by
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by status (comma-separated for multiple statuses)
 *       - in: query
 *         name: columns
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [employeeCode, firstName, lastName, fullName, dateOfBirth, gender, nationalId, address, phone, email, maritalStatus, status, userId, userName, createdOn, modifiedOn, createdBy, modifiedBy]
 *         style: form
 *         explode: false
 *         description: Columns to include in export (comma-separated)
 *         example: "employeeCode,firstName,lastName,email,phone"
 *     responses:
 *       '200':
 *         description: Excel file generated successfully
 *         headers:
 *           Content-Disposition:
 *             description: Attachment filename
 *             schema:
 *               type: string
 *               example: 'attachment; filename="employees_20250807.xlsx"'
 *           Content-Type:
 *             description: File content type
 *             schema:
 *               type: string
 *               example: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *               description: Excel file containing employee data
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
 *                   example: "Invalid export parameters"
 *                 errors:
 *                   type: string
 *                   example: "Page size must be between 10 and 1000"
 *       '401':
 *         description: Not authorized - Invalid or missing token
 *       '404':
 *         description: No data found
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
 *                   example: "Không có dữ liệu để export"
 *       '429':
 *         description: Too many requests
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
 *                   example: "Lỗi khi export dữ liệu nhân viên"
 */
router.get(
  "/excel/export",
  protect,
  generalRateLimiter,
  employeeExcelController.exportEmployees
);

/**
 * @swagger
 * /employees/excel/template:
 *   get:
 *     tags: [Employees]
 *     summary: Download employee Excel import template
 *     description: Download a pre-formatted Excel template with headers and sample data for employee import
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Template file downloaded successfully
 *         headers:
 *           Content-Disposition:
 *             description: Attachment filename
 *             schema:
 *               type: string
 *               example: 'attachment; filename="employee_import_template.xlsx"'
 *           Content-Type:
 *             description: File content type
 *             schema:
 *               type: string
 *               example: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *               description: Excel template file with headers and sample data
 *       '401':
 *         description: Not authorized - Invalid or missing token
 *       '429':
 *         description: Too many requests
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
 *                   example: "Lỗi khi tạo template import nhân viên"
 */
router.get(
  "/excel/template",
  protect,
  generalRateLimiter,
  employeeExcelController.getImportTemplate
);

/**
 * @swagger
 * /employees/excel/import:
 *   post:
 *     tags: [Employees]
 *     summary: Import employees from Excel file
 *     description: Import employee data from Excel file with validation and duplicate checking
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
 *                 type: string
 *                 format: binary
 *                 description: Excel file containing employee data (.xlsx format, max 5MB, up to 1000 rows)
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
 *                   example: "Import thành công 8/10 nhân viên"
 *                 errors:
 *                   type: array
 *                   items:
 *                     type: string
 *                   example: []
 *                 summary:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: number
 *                       description: Total number of rows processed
 *                       example: 10
 *                     successful:
 *                       type: number
 *                       description: Number of employees successfully imported
 *                       example: 8
 *                     failed:
 *                       type: number
 *                       description: Number of rows that failed validation or import
 *                       example: 2
 *                 failedRows:
 *                   type: array
 *                   description: Details of failed rows with error messages
 *                   items:
 *                     $ref: '#/components/schemas/EmployeeImportError'
 *       '400':
 *         description: Bad request - Invalid file or data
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
 *                   example: "File import không được để trống"
 *                 errors:
 *                   type: string
 *                   example: "File không có dữ liệu hoặc định dạng không đúng"
 *       '401':
 *         description: Not authorized - Invalid or missing token
 *       '413':
 *         description: File too large - File exceeds 5MB limit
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
 *                   example: "File Excel quá lớn, vui lòng tải lên file nhỏ hơn 5MB"
 *       '429':
 *         description: Too many requests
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
 *                   example: "Lỗi khi xử lý file import"
 */


router.post(
  "/excel/import",
  protect,
  excelSizeLimit,
  uploadSingleExcel,
  generalRateLimiter,
  employeeExcelController.importEmployees
);


export default router;