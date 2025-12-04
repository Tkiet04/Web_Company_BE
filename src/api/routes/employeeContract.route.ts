import { Router } from "express";
import * as controller from "../../controllers/employeeContract.controller";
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
 * /employee-contracts:
 *   get:
 *     summary: Get all employee contracts
 *     tags: [Employee Contracts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of employee contracts
 */
router.get("/", protect, generalRateLimiter, controller.getAllEmployeeContracts);

/**
 * @swagger
 * /employee-contracts/search:
 *   get:
 *     summary: Search employee contracts
 *     tags: [Employee Contracts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         required: true
 *         schema:
 *           type: string
 *         description: Search term for contract details or number
 *     responses:
 *       200:
 *         description: Search results
 *       400:
 *         description: Search parameter required
 */
router.get("/search", protect, generalRateLimiter, controller.searchEmployeeContracts);

export default router;