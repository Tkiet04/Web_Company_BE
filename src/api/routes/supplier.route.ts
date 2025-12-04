import {
  addSupplierGroup,
  deleteSupplierGroup,
  getSupplierGroup,
  updateSupplierGroup,
} from "../../controllers/supplier.controller";
import { validateId } from "../../middleware";
import { protect } from "../../middleware/auth.middleware";
import { Router } from "express";

const router = Router();

router.get("/group", protect, getSupplierGroup);
router.put("/group/:id", protect, validateId, updateSupplierGroup);
router.post("/group", protect, addSupplierGroup);
router.delete("/group/:id", protect, validateId, deleteSupplierGroup);

export default router;
