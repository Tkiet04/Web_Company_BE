import { Router } from 'express';
import * as twoFAController from '../../controllers/2fa.controller';
import { protect } from '../../middleware/auth.middleware';
import { strictRateLimiter } from '../../middleware/rateLimit.middleware';
import { validateRequest } from '../../middleware/validation.middleware';

const router: Router = Router();

router.get(
  '/status',
  protect,
  twoFAController.get2FAStatus
);

router.post(
  '/add-method',
  protect,
  strictRateLimiter,
  validateRequest('addMethod'),
  twoFAController.addMethod
);

router.put(
  '/verify',
  protect,
  strictRateLimiter,
  validateRequest('verify'),
  twoFAController.verify
);

router.put(
  '/disable',
  protect,
  strictRateLimiter,
  twoFAController.disable
);

router.post(
    '/send-otp-remove-method',
    protect,
    strictRateLimiter,
    validateRequest('sendOtpRemoveMethod'),
    twoFAController.sendOtpRemoveMethod
);

router.delete(
  '/remove-method',
  protect,
  strictRateLimiter,
  validateRequest('removeMethod'),
  twoFAController.removeMethod
);

router.post(
  '/send-otp',
  validateRequest('sendOtp'),
  twoFAController.sendOtp
);

router.post(
  '/verify-login',
  validateRequest('verifyLogin'),
  twoFAController.verifyLogin
);



export default router; 