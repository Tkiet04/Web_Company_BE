import { Router } from "express";
import * as controller from "../../controllers/employee.controller";
import {
  securityHeaders,
  validateContentType,
  sanitizeInput,
  protect,
  generalRateLimiter,
} from "../../middleware";

const router: Router = Router();
router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);

/**
 * @swagger
 * /employees:
 *   get:
 *     summary: Get all employees
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of employees
 */
router.get("/", protect, generalRateLimiter, controller.getAllEmployees);

/**
 * @swagger
 * /employees/search:
 *   get:
 *     summary: Search employees
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         required: true
 *         schema:
 *           type: string
 *         description: Search term for employee name or code
 *     responses:
 *       200:
 *         description: Search results
 *       400:
 *         description: Search parameter required
 */
router.get("/search", protect, generalRateLimiter, controller.searchEmployees);

export default router;