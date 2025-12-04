import { Router } from "express";
import * as voucherController from "../../controllers/voucher.controller";
import { protect } from "../../middleware/auth.middleware";
import { validateId, validateRequest } from "../../middleware";

const router :Router = Router();

router.get("/", protect, validateRequest("getAllVouchers"), voucherController.getAllVoucher);
router.post("/", protect, validateRequest("createVoucher"), voucherController.createVoucher);
router.put("/:id", protect, validateId, validateRequest("updateVoucher"), voucherController.updateVoucher);
router.delete("/:id", protect, validateId, validateRequest("deleteVoucher"), voucherController.deleteVoucher);

export default router;