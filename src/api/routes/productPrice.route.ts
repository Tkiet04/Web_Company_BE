import { Router } from "express";
import * as productPriceController from "../../controllers/productPrice.controller";
import { protect } from "../../middleware/auth.middleware";
import { validateRequest } from '../../middleware/validation.middleware';

const router: Router = Router();

router.get('/', protect, validateRequest('getAllProductPrice'), productPriceController.getAllProductPrice);

router.get('/history/:productId', protect, validateRequest('getProductPriceHistory'), productPriceController.getProductPriceHistory);

router.get('/active/:productId', protect, validateRequest('getActiveProductPrice'), productPriceController.getActiveProductPrice);

router.get('/:productId', protect, validateRequest('getLatestProductPrice'), productPriceController.getLatestProductPrice);

router.post('/', protect, validateRequest('createProductPrice'), productPriceController.createProductPrice);

export default router;