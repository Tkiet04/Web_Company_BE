import { protect } from "../../middleware/auth.middleware";
import { Router } from "express";
import {
  getPositions,
  addPosition,
  updatePosition,
  deletePosition,
  getPosition,
  getAllBasePositions,
} from "../../controllers/position.controller";
import { validateId, validateRequest } from "../../middleware";

const router = Router();

router.get("/", protect, getPositions);
router.get("/get-by-id/:id", protect, validateId, getPosition);
router.post("/add", protect, validateRequest("addPosition"), addPosition);
router.put(
  "/update/:id",
  protect,
  validateId,
  validateRequest("updatePosition"),
  updatePosition
);
router.delete("/:id", protect, validateId, deletePosition);

/**
 * @swagger
 * /positions:
 *   get:
 *     summary: Get all positions for select option
 *     tags: [Positions]
 *     responses:
 *       200:
 *         description: List of positions (Id, Title)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   Id:
 *                     type: string
 *                   Title:
 *                     type: string
 *             example:
 *               - Id: "1"
 *                 Title: "Developer"
 */
router.get("/base", protect, getAllBasePositions);

export default router;
