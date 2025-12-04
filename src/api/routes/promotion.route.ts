import {
  changeStatus,
  createPromotion,
  deletePromotion,
  getAllPromotions,
  updatePromotion,
} from "../../controllers/promotion.controller";
import {
  createPromotionDetail,
  deletePromotionDetail,
  getPromotionDetail,
} from "../../controllers/promotionDetail.controller";
import { validateId, validateRequest } from "../../middleware";
import { protect } from "../../middleware/auth.middleware";
import { Router } from "express";

const router = Router();

router.get("/", protect, getAllPromotions);
router.post("/", protect, validateRequest("addPromotion"), createPromotion);
router.put(
  "/:id",
  protect,
  validateId,
  validateRequest("updatePromotion"),
  updatePromotion
);
router.delete("/:id", protect, validateId, deletePromotion);
router.patch(
  "/:id",
  protect,
  validateId,
  validateRequest("changeStatusPromotion"),
  changeStatus
);
router.get("/detail", protect, getPromotionDetail);
router.post(
  "/detail",
  protect,
  validateRequest("createPromotionDetail"),
  createPromotionDetail
);
router.delete(
  "/detail/:id",
  protect,
  validateId,
  deletePromotionDetail
);

export default router;
