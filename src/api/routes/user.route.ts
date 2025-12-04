import { Router } from "express";
import * as userController from "../../controllers/user.controller";
import { protect } from "../../middleware/auth.middleware";
import { checkUserExists } from "../../middleware/userExists.middleware";
import {
  validateRequest,
  validateId,
  sanitizeInput,
} from "../../middleware/validation.middleware";
import {
  generalRateLimiter,
  strictRateLimiter,
} from "../../middleware/rateLimit.middleware";
import {
  securityHeaders,
  validateContentType,
} from "../../middleware/security.middleware";
import {
  excelSizeLimit,
  uploadSingleExcel,
  validateUserExcelContent,
} from "../../middleware/excel.middleware";

const router: Router = Router();

// Apply security headers to all routes
router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id:
 *           type: string # <-- IMPORTANT: Changed from 'integer' to 'string' for Snowflake ID
 *           description: The user's unique Snowflake ID.
 *           example: "1738399990833217536"
 *         name:
 *           type: string
 *           description: The user's name.
 *           example: Jane Doe
 *         email:
 *           type: string
 *           description: The user's email.
 *           example: jane.doe@example.com
 *     UserWithRoles:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: The user's unique Snowflake ID.
 *           example: "1738399990833217536"
 *         UserName:
 *           type: string
 *           description: The user's username.
 *           example: "jane.doe"
 *         Email:
 *           type: string
 *           description: The user's email.
 *           example: "jane.doe@example.com"
 *         roles:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *                 description: The role's unique ID.
 *               name:
 *                 type: string
 *                 description: The role's name.
 *               description:
 *                 type: string
 *                 description: The role's description.
 *           example: [
 *             {
 *               "id": "1738399990833217537",
 *               "name": "Admin",
 *               "description": "Administrator role"
 *             }
 *           ]
 */

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management and retrieval
 */

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Register a new user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *             properties:
 *               displayName:
 *                 type: string
 *               userName:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *     responses:
 *       '201':
 *         description: User created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       '400':
 *         description: Bad request (e.g., invalid data).
 *       '429':
 *         description: Too many requests.
 */

router.post(
  "/",
  protect,
  validateRequest("createUser"),
  userController.createUser
);

/**
 * @swagger
 * /users:
 *   patch:
 *     summary: Retrieve a paginated list of users with search and sorting
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               pageNum:
 *                 type: integer
 *                 minimum: 1
 *                 default: 1
 *                 description: Page number (starts from 1)
 *                 example: 1
 *               pageSize:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *                 default: 10
 *                 description: Number of items per page
 *                 example: 10
 *               search:
 *                 type: string
 *                 description: Search term to filter users
 *                 example: "john"
 *               searchBy:
 *                 type: string
 *                 enum: [username, email, displayName, phone]
 *                 description: Specific field to search in (if not provided, searches across all fields)
 *                 example: "username"
 *               sortBy:
 *                 type: string
 *                 enum: [UserName, Email, DisplayName, Phone, Status, CreatedOn, ModifiedOn]
 *                 default: "CreatedOn"
 *                 description: Field to sort by. Use Status to sort by user status priority.
 *                 example: "CreatedOn"
 *               sortOrder:
 *                 type: string
 *                 enum: [asc, desc]
 *                 default: "desc"
 *                 description: Sort order - asc for ascending (A-Z, oldest first), desc for descending (Z-A, newest first)
 *                 example: "desc"
 *               status:
 *                 oneOf:
 *                   - type: string
 *                     default: "ACT"
 *                     description: Filter users by a single status (ACT, INACT, BAN, DEL, etc.)
 *                     example: "ACT"
 *                   - type: array
 *                     items:
 *                       type: string
 *                     description: Filter users by multiple statuses
 *                     example: ["ACT", "BAN", "INACT"]
 *                     minItems: 1
 *     responses:
 *       '200':
 *         description: A paginated list of users.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *                 code:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *                 pageNum:
 *                   type: integer
 *                   example: 1
 *                 pageSize:
 *                   type: integer
 *                   example: 10
 *                 total:
 *                   type: integer
 *                   example: 24
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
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
  validateRequest("findAllUser"),
  userController.getAllUsers
);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Retrieve a single user by ID
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string # <-- IMPORTANT: Changed from 'integer' to 'string' for Snowflake ID
 *         description: The user's Snowflake ID.
 *     responses:
 *       '200':
 *         description: A single user.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       '400':
 *         description: Invalid ID format.
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: User not found.
 *       '429':
 *         description: Too many requests.
 */
router.get(
  "/:id",
  protect,
  generalRateLimiter,
  validateId,
  userController.getUserById
);

/**
 * @swagger
 * /users/{id}/roles:
 *   get:
 *     summary: Retrieve a single user by ID with their roles
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The user's Snowflake ID.
 *     responses:
 *       '200':
 *         description: A single user with roles.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserWithRoles'
 *       '400':
 *         description: Invalid ID format.
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: User not found.
 *       '429':
 *         description: Too many requests.
 */
router.get(
  "/:id/roles",
  protect,
  generalRateLimiter,
  validateId,
  userController.getUserByIdWithRoles
);

/**
 * @swagger
 * /users/password:
 *   put:
 *     summary: Update user password
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *                 description: Current password
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 description: New password (minimum 6 characters)
 *     responses:
 *       '200':
 *         description: Password updated successfully.
 *       '400':
 *         description: Invalid password or validation error.
 *       '401':
 *         description: Not authorized or incorrect current password.
 *       '404':
 *         description: User not found.
 *       '429':
 *         description: Too many requests.
 */
router.put(
  "/password",
  protect,
  strictRateLimiter,
  validateRequest("updatePassword"),
  userController.updatePassword
);

/**
 * @swagger
 * /users/reset-password:
 *   post:
 *     summary: Admin reset user password and send new password via email
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *             properties:
 *               id:
 *                 type: number
 *                 description: User ID
 *                 example: 5371928457
 *     responses:
 *       '200':
 *         description: Password reset and sent to user's email.
 *       '400':
 *         description: Invalid ID or user not found.
 *       '401':
 *         description: Not authorized.
 *       '403':
 *         description: Admin access required.
 */
router.post(
  "/reset-password",
  protect,
  validateId,
  userController.resetPassword
);

/**
 * @swagger
 * /users/info:
 *   patch:
 *     summary: Update user information (username, email, phone)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - phone
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *     responses:
 *       '200':
 *         description: User information updated successfully.
 *       '400':
 *         description: Invalid request or validation error.
 *       '401':
 *         description: Not authorized.
 *       '429':
 *         description: Too many requests.
 */
router.put(
  "/:id",
  protect,
  generalRateLimiter,
  userController.updateUser
);

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     summary: Delete a user by changing status to 'DEL'
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The user's Snowflake ID.
 *     responses:
 *       '200':
 *         description: User deleted successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "User deleted successfully"
 *                 code:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *                 data:
 *                   type: object
 *                   nullable: true
 *                   example: null
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       '400':
 *         description: User is already deleted or invalid request.
 *       '401':
 *         description: Not authorized.
 *       '403':
 *         description: Admin access required.
 *       '404':
 *         description: User not found.
 *       '429':
 *         description: Too many requests.
 */
router.delete("/:id", protect, userController.deleteUser);

/**
 * @swagger
 * /users/import:
 *   post:
 *     summary: Import users from Excel file (.xlsx)
 *     tags: [Users]
 *     consumes:
 *       - multipart/form-data
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       '200':
 *         description: Import successful.
 *       '400':
 *         description: Invalid file.
 *       '401':
 *         description: Not authorized.
 *       '403':
 *         description: Admin access required.
 */
router.post(
  "/import",
  protect,
  excelSizeLimit,
  uploadSingleExcel,
  validateUserExcelContent,
  userController.importUsers
);

/**
 * @swagger
 * /users/export:
 *   get:
 *     summary: Export users to Excel file (.xlsx)
 *     tags: [Users]
 *     responses:
 *       '200':
 *         description: Excel file download.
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
router.post("/export", protect, userController.exportUsers);

/**
 * @swagger
 * /users/excel/template:
 *   get:
 *     summary: Download the Excel template for user import
 *     tags: [Users]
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
  userController.downloadUserImportTemplate
);

/**
 * @swagger
 * /users/{userId}/role:
 *   post:
 *     summary: Assign a role to a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The user's Snowflake ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - roleId
 *             properties:
 *               roleId:
 *                 type: string
 *                 description: Role ID to assign
 *               expiresAt:
 *                 type: string
 *                 format: date-time
 *                 description: Expiration date (ISO 8601), optional
 *     responses:
 *       200:
 *         description: Role assigned successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserRoleAssignment'
 *       400:
 *         description: Invalid input or validation error.
 *       401:
 *         description: Not authorized.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: User or role not found.
 */
router.post(
  "/:userId/role",
  protect,
  checkUserExists,
  validateRequest("assignRole"),
  userController.assignRole
);

/**
 * @swagger
 * /users/{userId}/role:
 *   get:
 *     summary: Get all active roles of a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: The user's Snowflake ID.
 *     responses:
 *       200:
 *         description: List of active roles for the user.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/UserRoleAssignment'
 *       401:
 *         description: Not authorized.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: User not found.
 */
router.get(
  "/:userId/role",
  protect,
  checkUserExists,
  validateRequest("getRole"),
  userController.getRole
);

/**
 * @swagger
 * /users/{userId}/role:
 *   delete:
 *     summary: Remove role from a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The user's Snowflake ID.
 *     responses:
 *       200:
 *         description: All roles removed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "All roles removed successfully"
 *                 code:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *                 data:
 *                   type: object
 *                   nullable: true
 *                   example: null
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       401:
 *         description: Not authorized.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: User not found.
 */
router.delete(
  "/:userId/role",
  protect,
  checkUserExists,
  validateRequest("removeRole"),
  userController.removeRole
);

router.patch(
  "/unlock",
  protect,
  userController.unlockUser
);



export default router;
