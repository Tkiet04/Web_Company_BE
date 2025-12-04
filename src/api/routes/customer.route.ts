import { Router } from "express";
import * as customerController from "../../controllers/customer.controller";
import { protect } from "../../middleware/auth.middleware";
import { generalRateLimiter } from "../../middleware/rateLimit.middleware";
import { sanitizeInput, validateRequest, validateId } from "../../middleware/validation.middleware";
import { get } from "http";

const router: Router = Router();

router.use(sanitizeInput);

router.get("/groups", protect, generalRateLimiter, customerController.getAllCustomerGroup);
router.post("/groups", protect, validateRequest("createCustomerGroup"), customerController.createCustomerGroup);
router.put("/groups/:id", protect, validateId, validateRequest("updateCustomerGroup"), customerController.updateCustomerGroup);
router.delete("/groups/:id", protect, validateId, validateRequest("deleteCustomerGroup"), customerController.deleteCustomerGroup); 
router.get("/groups/:id", protect, validateId, customerController.getCustomerGroupDetail);

router.get("/", protect, generalRateLimiter, validateRequest("listCustomers"), customerController.listCustomers);
router.post("/", protect, validateRequest("createCustomer"), customerController.createCustomer);

router.get("/ranks", protect, generalRateLimiter, validateRequest("listCustomerRanks"), customerController.listCustomerRanks);
router.post("/ranks", protect, validateRequest("createCustomerRank"), customerController.createCustomerRank);
router.get("/ranks/:id", protect, validateId, customerController.getCustomerRankDetail);
router.put("/ranks/:id", protect, validateId, validateRequest("updateCustomerRank"), customerController.updateCustomerRank);
router.delete("/ranks/:id", protect, validateId, customerController.deleteCustomerRank);

router.put("/:id", protect, validateRequest("updateCustomer"), customerController.updateCustomer);
router.get("/:id", protect, validateId, customerController.getCustomerDetail);

export default router;


