import { Router } from "express";
import * as productController from "../../controllers/product.controller";
import { protect } from "../../middleware/auth.middleware";
import { generalRateLimiter } from "../../middleware/rateLimit.middleware";
import { sanitizeInput, validateRequest, validateId } from "../../middleware/validation.middleware";
import { uploadAny } from "../../middleware/image.middleware";
import { excelSizeLimit, uploadSingleExcel, validateProductExcelContent } from "../../middleware/excel.middleware";
const router = Router();
router.use(sanitizeInput);

router.get("/", protect, validateRequest("listProducts"), productController.listProducts);
router.get("/for-select", protect, productController.getProductsForSelect);
router.post("/", protect, uploadAny, validateRequest("createProduct"), productController.createProduct);
router.get("/stats/by-category", protect, generalRateLimiter, validateRequest("getProductCountGroupedByCategory"), productController.getProductCountGroupedByCategory);
router.get("/user/products", protect, generalRateLimiter, productController.getUserProducts);
router.get("/by-type/:productType", protect, generalRateLimiter, productController.getProductsByType);
router.get("/with-unit-price", protect, validateRequest("getProductsWithUnitPrice"), productController.getProductsWithUnitPrice);
router.put("/:id", protect, uploadAny, validateRequest("updateProduct"), productController.updateProduct);
router.get("/:id", protect, validateId, productController.getProductDetail);
router.delete("/:id", protect, validateId, productController.deleteProduct);
// Excel import/export routes
router.post(
    "/excel/import",
    protect,
    excelSizeLimit,
    uploadSingleExcel,
    validateProductExcelContent,
    productController.importProducts
  );
  
  router.get(
    "/excel/export",
    protect,
    generalRateLimiter,
    productController.exportProducts
  );
  
  router.get(
  "/excel/template",
  protect,
  generalRateLimiter,
  productController.downloadProductImportTemplate
);

  

export default router; 
