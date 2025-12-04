import { Router } from 'express';
import * as notificationController from '../../controllers/notification.controller';
import { protect } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validation.middleware';

const router: Router = Router();

router.post(
  '/setting',
  protect,
  validateRequest('updateNotificationSetting'),
  notificationController.updateNotificationSetting
);

router.post(
  '/setting/get',
  protect,
  validateRequest('getNotificationSetting'),
  notificationController.getNotificationSettingController
);

router.post(
  '/email/configure',
  protect,
  validateRequest('configureEmailSettings'),
  notificationController.configureEmail
);

router.get(
  '/email/settings',
  protect,
  notificationController.getEmail
);

router.get(
  '/template',
  protect,
  validateRequest('getAllNotificationTemplate'),
  notificationController.getAllNotificationTemplate
);

router.post(
  '/template/language',
  protect,
  validateRequest('createNotificationTemplateLanguage'),
  notificationController.createNotificationTemplateLanguage
);

router.put(
  '/template/language/:id',
  protect,
  validateRequest('updateNotificationTemplateLanguage'),
  notificationController.updateNotificationTemplateLanguage
);

router.delete(
  '/template/:id',
  protect,
  validateRequest('deleteNotificationTemplate'),
  notificationController.deleteNotificationTemplate
);

router.get(
  '/template/language/:id',
  protect,
  notificationController.getNotificationTemplateLanguage
);

router.get(
  '/language-options',
  protect,
  notificationController.getLanguageOptions
);

export default router; 