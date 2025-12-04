import { Router } from "express";
import * as controller from "../../controllers/category.controller";
import { protect } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", protect, validateRequest("getCategories"), controller.getCategories);
router.get("/all", protect, validateRequest("getAllCategories"), controller.getAllCategories);
router.get("/level-1", protect, controller.getLevel1);
router.get("/:id", protect, validateRequest("getCategoryById"), controller.getCategoryById);
router.get("/:id/children", protect, validateRequest("getCategoryById"), controller.getChildren);
router.post("/", protect, validateRequest("createCategory"), controller.createCategory);
router.put("/:id", protect, validateRequest("updateCategory"), controller.updateCategory);
router.delete("/:id", protect, validateRequest("deleteCategory"), controller.deleteCategory);

export default router;


