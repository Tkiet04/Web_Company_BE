import { Request, Response } from 'express';
import * as notificationService from '../services/notification.service';
import { 
  NotificationSettingResponse, 
  GetNotificationSettingResponse,
  EmailConfigResponse,
  GetNotificationTemplateResponse,
  DeleteNotificationTemplateResponse,
  NotificationTemplateLanguageResponse,
  UpdateNotificationTemplateLanguageResponse
} from '../types/response/notification';
import {
  AuthWithBody,
  AuthWithParams,
  BodyRequest,
  QueryRequest
} from '../types/request/base';
import {
  ConfigureNotificationSettingRequest,
  GetNotificationSettingRequest,
  ConfigureEmailSettingsRequest,
  GetNotificationTemplateRequest,
  NotificationTemplateLanguageRequest,
  UpdateNotificationTemplateLanguageRequest
} from '../types/request/notification';
import { catchAsyncErrorWithCode } from '../utils/catchAsyncError';

export const updateNotificationSetting = catchAsyncErrorWithCode(
  async (req: AuthWithBody<ConfigureNotificationSettingRequest>, res: Response<NotificationSettingResponse>) => {
    const result = await notificationService.configureNotificationSetting(req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_NOTIFICATION_SETTING_ERROR"
);

export const getNotificationSettingController = catchAsyncErrorWithCode(
  async (req: BodyRequest<GetNotificationSettingRequest>, res: Response<GetNotificationSettingResponse>) => {
    const result = await notificationService.getNotificationSetting(req);
    res.status(result.statusCode).json(result);
  },
  "GET_NOTIFICATION_SETTING_ERROR"
);

export const configureEmail = catchAsyncErrorWithCode(
  async (req: AuthWithBody<ConfigureEmailSettingsRequest>, res: Response<EmailConfigResponse>) => {
    const result = await notificationService.configureEmailSettings(req);
    res.status(result.statusCode).json(result);
  },
  "CONFIGURE_EMAIL_ERROR"
);

export const getEmail = catchAsyncErrorWithCode(
  async (req: Request, res: Response<EmailConfigResponse>) => {
    const result = await notificationService.getEmailSettings();
    res.status(result.statusCode).json(result);
  },
  "GET_EMAIL_SETTINGS_ERROR"
);

export const getAllNotificationTemplate = catchAsyncErrorWithCode(
  async (req: QueryRequest<GetNotificationTemplateRequest>, res: Response<GetNotificationTemplateResponse>) => {
    const result = await notificationService.getAllNotificationTemplate(req);
    res.status(result.statusCode).json(result);
  },
  "GET_ALL_NOTIFICATION_TEMPLATE_ERROR"
);

export const createNotificationTemplateLanguage = catchAsyncErrorWithCode(
  async (req: AuthWithBody<NotificationTemplateLanguageRequest>, res: Response<NotificationTemplateLanguageResponse>) => {
    const result = await notificationService.createNotificationTemplateLanguage(req);
    res.status(result.statusCode).json(result);
  },
  "CREATE_NOTIFICATION_TEMPLATE_LANGUAGE_ERROR"
);

export const updateNotificationTemplateLanguage = catchAsyncErrorWithCode(
  async (req: AuthWithParams<{ id: string }> & AuthWithBody<UpdateNotificationTemplateLanguageRequest>, res: Response<UpdateNotificationTemplateLanguageResponse>) => {
    const result = await notificationService.updateNotificationTemplateLanguage(BigInt(req.params.id), req);
    res.status(result.statusCode).json(result);
  },
  "UPDATE_NOTIFICATION_TEMPLATE_LANGUAGE_ERROR"
);

export const deleteNotificationTemplate = catchAsyncErrorWithCode(
  async (req: AuthWithParams<{ id: string }>, res: Response<DeleteNotificationTemplateResponse>) => {
    const result = await notificationService.deleteNotificationTemplate(BigInt(req.params.id));
    res.status(result.statusCode).json(result);
  },
  "DELETE_NOTIFICATION_TEMPLATE_ERROR"
);

export const getNotificationTemplateLanguage = catchAsyncErrorWithCode(
  async (req: AuthWithParams<{ id: string }>, res: Response<NotificationTemplateLanguageResponse>) => {
    const result = await notificationService.getNotificationTemplateLanguage(BigInt(req.params.id));
    res.status(result.statusCode).json(result);
  },
  "GET_NOTIFICATION_TEMPLATE_LANGUAGE_ERROR"
);

export const getLanguageOptions = catchAsyncErrorWithCode(
  async (req: Request, res: Response) => {
    const result = await notificationService.getLanguageOptions();
    res.status(result.statusCode).json(result);
  },
  "GET_LANGUAGE_OPTIONS_ERROR"
);
