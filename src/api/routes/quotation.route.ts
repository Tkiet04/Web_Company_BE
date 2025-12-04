import { Router } from "express";
import * as quotationController from "../../controllers/quotation.controller";
import { protect } from "../../middleware/auth.middleware";
import { generalRateLimiter } from "../../middleware/rateLimit.middleware";
import { validateId, validateRequest } from "../../middleware/validation.middleware";

const router: Router = Router();

router.post("/", protect, validateRequest("createQuotation"), quotationController.createQuotation);
router.post("/details", protect, validateRequest("createQuotationDetail"), quotationController.createQuotationDetail);
router.get("/:id", protect, generalRateLimiter, validateId, quotationController.getQuotationDetail);

export default router;


