import { Router } from "express";
import * as orderController from "../../controllers/order.controller";
import { protect } from "../../middleware/auth.middleware";
import { generalRateLimiter } from "../../middleware/rateLimit.middleware";
import { validateId, validateRequest } from "../../middleware/validation.middleware";

const router: Router = Router();

router.get("/:id", protect, generalRateLimiter, validateRequest("getOrdersOfUser"), orderController.getOrdersOfUser);
router.get("/order-detail/:id", protect, generalRateLimiter, validateId, orderController.getOrderDetail);

export default router;


