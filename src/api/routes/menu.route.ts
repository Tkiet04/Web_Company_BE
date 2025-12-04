import { protect } from "../../middleware/auth.middleware";
import { Router } from "express";
import { getFunctionMenu } from "../../controllers/menu.controller";

const router = Router();

router.get("/",protect, getFunctionMenu);

export default router;
