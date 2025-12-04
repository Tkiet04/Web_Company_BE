import { Router } from "express";
import * as controller from "../../controllers/role.controller";
import { protect } from "../../middleware/auth.middleware";
import {
  validateRequest,
  validateId,
  sanitizeInput,
} from "../../middleware/validation.middleware";
import {
  generalRateLimiter,
  strictRateLimiter,
  userRateLimiter,
} from "../../middleware/rateLimit.middleware";
import {
  securityHeaders,
  validateContentType,
} from "../../middleware/security.middleware";

/**
 * @swagger
 * components:
 *   schemas:
 *     Role:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: The role's unique Snowflake ID.
 *           example: "1738399990833217537"
 *         name:
 *           type: string
 *           description: The role's name.
 *           example: Admin
 *         description:
 *           type: string
 *           description: The role's description.
 *           example: Administrator role
 *         isSystemRole:
 *           type: boolean
 *           description: Is system role.
 *           example: false
 *         status:
 *           type: string
 *           description: Status of the role.
 *           example: ACT
 *         createdOn:
 *           type: string
 *           format: date-time
 *           description: Creation date.
 *         createdBy:
 *           type: string
 *           description: Creator.
 *         modifiedOn:
 *           type: string
 *           format: date-time
 *           description: Last modified date.
 *         modifiedBy:
 *           type: string
 *           description: Last modifier.
 *     PageResponse_Role:
 *       type: object
 *       properties:
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Role'
 *         page:
 *           type: integer
 *           example: 1
 *         pageSize:
 *           type: integer
 *           example: 10
 *         total:
 *           type: integer
 *           example: 100
 *
 * tags:
 *   name: Roles
 *   description: Role management and retrieval
 */

/**
 * @swagger
 * /roles:
 *   get:
 *     summary: Retrieve a list of roles
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Search roles by keyword (partial match on name or description)
 *       - in: query
 *         name: isSystemRole
 *         schema:
 *           type: boolean
 *         description: Filter by system role (true/false)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by status (e.g. ACT, DEL)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *         description: Number of items per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *         description: "Field to sort by (e.g. name, createdOn)"
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: "Sort order, asc or desc"
 *     responses:
 *       '200':
 *         description: Paginated list of roles.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PageResponse_Role'
 *       '401':
 *         description: Not authorized, token failed or not provided.
 *       '429':
 *         description: Too many requests.
 */

/**
 * @swagger
 * /roles/{id}:
 *   get:
 *     summary: Retrieve a single role by ID
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The role's unique Snowflake ID.
 *     responses:
 *       '200':
 *         description: A single role.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Role'
 *       '400':
 *         description: Invalid ID format.
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: Role not found.
 *       '429':
 *         description: Too many requests.
 */

/**
 * @swagger
 * /roles/{id}:
 *   put:
 *     summary: Update a role by ID
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The role's unique Snowflake ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               isSystemRole:
 *                 type: boolean
 *     responses:
 *       '200':
 *         description: Role updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Role'
 *       '400':
 *         description: Invalid data.
 *       '404':
 *         description: Role not found.
 *       '429':
 *         description: Too many requests.
 */

/**
 * @swagger
 * /roles/delete:
 *   delete:
 *     summary: Delete a role by ID (DELETE method with ID in body)
 *     tags: [Roles]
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
 *                 type: string
 *                 description: The role's unique Snowflake ID.
 *     responses:
 *       '200':
 *         description: Role deleted successfully.
 *       '400':
 *         description: Invalid ID format.
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: Role not found.
 *       '429':
 *         description: Too many requests.
 */

/**
 * @swagger
 * /roles:
 *   post:
 *     summary: Create a new role
 *     tags: [Roles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               isSystemRole:
 *                 type: boolean
 *     responses:
 *       '201':
 *         description: Role created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Role'
 *       '400':
 *         description: Bad request (e.g., invalid data).
 *       '429':
 *         description: Too many requests.
 */

/**
 * @swagger
 * /roles/{roleId}/functions:
 *   get:
 *     summary: Get functions by role
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Functions
 *       '401':
 */

/**
 * @swagger
 * /roles/{roleId}/functions/available:
 *   get:
 *     summary: Lấy danh sách function chưa gán cho role
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của role
 *     responses:
 *       '200':
 *         description: Danh sách function chưa gán cho role
 *       '401':
 *         description: Không có quyền truy cập
 */

/**
 * @swagger
 * /roles/{roleId}/functions:
 *   post:
 *     summary: Gán nhiều function cho role
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của role
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               type: object
 *               properties:
 *                 functionId:
 *                   type: string
 *                 create:
 *                   type: boolean
 *                 read:
 *                   type: boolean
 *                 update:
 *                   type: boolean
 *                 delete:
 *                   type: boolean
 *     responses:
 *       '200':
 *         description: Gán function thành công
 *       '401':
 *         description: Không có quyền truy cập
 */

/**
 * @swagger
 * /roles/functions:
 *   put:
 *     summary: Cập nhật quyền function cho role (roleId truyền trong body)
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               roleId:
 *                 type: string
 *               functionId:
 *                 type: string
 *               create:
 *                 type: boolean
 *               read:
 *                 type: boolean
 *               update:
 *                 type: boolean
 *               delete:
 *                 type: boolean
 *               status:
 *                 type: string
 *     responses:
 *       '200':
 *         description: Cập nhật thành công
 *       '401':
 *         description: Không có quyền truy cập
 */

/**
 * @swagger
 * /roles/functions/{roleFunctionId}:
 *   delete:
 *     summary: Xóa function khỏi role
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleFunctionId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của role-function mapping
 *     responses:
 *       '200':
 *         description: Xóa thành công
 *       '401':
 *         description: Không có quyền truy cập
 */

/**
 * @swagger
 * /roles/{id}/functions:
 *   get:
 *     summary: Lấy danh sách function phẳng theo cấp/phân quyền (drill-down)
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của role
 *       - in: query
 *         name: level
 *         required: false
 *         schema:
 *           type: string
 *         description: |
 *           Level của function (1, 2, 3). Chỉ sử dụng khi không có function_id.
 *           - level=1: lấy tất cả function root (level=1)
 *           - level=2: lấy tất cả function level 2 có con level 3 được gán quyền
 *           - level=3: lấy tất cả function level 3 được gán quyền
 *       - in: query
 *         name: function_id
 *         required: false
 *         schema:
 *           type: string
 *         description: |
 *           ID của function cha. Chỉ sử dụng khi không có level.
 *           Lấy tất cả function con trực tiếp của function_id đó (pid=function_id)
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *         description: |
 *           Trạng thái function, có thể truyền nhiều giá trị cách nhau bởi dấu phẩy, ví dụ: "ACTIVE,INACTIVE".
 *           Nếu không truyền sẽ lấy mặc định ACTIVE, INACTIVE.
 *     responses:
 *       200:
 *         description: Danh sách function phẳng theo cấp, mỗi function kèm quyền và role_function_id
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     description: ID của role_function mapping (null cho level 1, 2)
 *                   functionId:
 *                     type: string
 *                   functionName:
 *                     type: string
 *                   functionCode:
 *                     type: string
 *                   tableName:
 *                     type: string
 *                     nullable: true
 *                   create:
 *                     type: boolean
 *                   read:
 *                     type: boolean
 *                   update:
 *                     type: boolean
 *                   delete:
 *                     type: boolean
 *                   status:
 *                     type: string
 *                   roleId:
 *                     type: string
 *                   level:
 *                     type: integer
 *                   parentId:
 *                     type: string
 *                     nullable: true
 *       400:
 *         description: Bad request - Either level or function_id must be provided, but not both
 *       401:
 *         description: Unauthorized
 */

const router: Router = Router();

router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);

router.get(
  "/",
  protect,
  generalRateLimiter,
  validateRequest("getAllRoles"),
  controller.getAllRoles
);
router.get(
  "/:id",
  protect,
  strictRateLimiter,
  validateId,
  controller.getRoleById
);
router.post(
  "/",
  protect,
  strictRateLimiter,
  validateRequest("createRole"),
  controller.createRole
);
router.put(
  "/:id",
  protect,
  strictRateLimiter,
  validateId,
  validateRequest("updateRole"),
  controller.updateRole
);
router.delete(
  "/:id",
  protect,
  strictRateLimiter,
  validateId,
  controller.deleteRole
);

router.delete(
  "/functions/:id",
  protect,
  userRateLimiter,
  validateId,
  controller.removeFunctionFromRole
);
router.put(
  "/:id/functions",
  protect,
  userRateLimiter,
  validateId,
  controller.updateRoleFunction
);
router.post(
  "/:id/functions",
  protect,
  userRateLimiter,
  validateId,
  validateRequest("assignFunction"),
  controller.assignFunction
);
router.get(
  "/:id/functions/available",
  protect,
  userRateLimiter,
  validateId,
  controller.getAvailableFunctionsForRole
);
router.get(
  "/:id/functions",
  protect,
  userRateLimiter,
  validateId,
  controller.getFunctionsByRoleAndLevel
);
router.get(
  "/:id/user/functions",
  protect,
  userRateLimiter,
  validateId,
  controller.getFunctionsByUser
);

export default router;
