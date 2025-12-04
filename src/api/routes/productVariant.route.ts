import { Router } from "express";
import * as controller from "../../controllers/productVariant.controller";
import { protect } from "../../middleware/auth.middleware";
import { generalRateLimiter } from "../../middleware/rateLimit.middleware";
import { sanitizeInput, validateRequest, validateId } from "../../middleware/validation.middleware";

const router: Router = Router();

router.use(sanitizeInput);

router.get("/", protect, generalRateLimiter, validateRequest("listProductVariants"), controller.list);
router.post("/", protect, generalRateLimiter, validateRequest("createProductVariant"), controller.create);
router.put("/:id", protect, generalRateLimiter, validateId, validateRequest("updateProductVariant"), controller.update);
router.get("/:id", protect, generalRateLimiter, validateId, controller.detail);
router.delete("/:id", protect, generalRateLimiter, validateId, controller.remove);
router.get("/by-product/:productId", protect, generalRateLimiter, validateRequest("listProductVariantsByProductId"), controller.getByProductId);

export default router;


