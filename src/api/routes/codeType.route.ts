import { Router } from "express";
import * as codeTypeController from "../../controllers/codeType.controller";
import { securityHeaders, validateContentType, sanitizeInput, protect } from "../../middleware";

const router: Router = Router();

router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);
router.use(protect);

/**
 * @swagger
 * tags:
 *   name: CodeTypes
 *   description: Quản lý danh mục CodeType (chỉ xem)
 */

/**
 * @swagger
 * /code-types/grouped:
 *   get:
 *     summary: Lấy danh sách code types theo group
 *     tags: [CodeTypes]
 *     responses:
 *       200:
 *         description: Thành công
 */
router.get("/grouped", codeTypeController.getCodeTypeByGroup);

/**
 * @swagger
 * /code-types:
 *   get:
 *     summary: Lấy danh sách code types phân trang
 *     tags: [CodeTypes]
 *     parameters:
 *       - in: query
 *         name: group
 *         schema:
 *           type: string
 *         description: Lọc theo group
 *       - in: query
 *         name: pageNum
 *         schema:
 *           type: integer
 *         default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *         default: 10
 *     responses:
 *       200:
 *         description: Thành công
 */
router.get("/", codeTypeController.getCodeTypes);
router.get("/all-group", codeTypeController.getAllGroup);

export default router;
