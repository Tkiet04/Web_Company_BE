import * as notificationDb from '../db/notification.db-prisma';
import { 
    NotificationSettingResponse, 
    EmailConfigResponse,
    GetNotificationSettingResponse,
    NotificationTemplateLanguageResponse,
    UpdateNotificationTemplateLanguageResponse,
} from '../types/response/notification';
import {
    ConfigureNotificationSettingRequest,
    ConfigureEmailSettingsRequest,
    GetNotificationSettingRequest,
    GetNotificationTemplateRequest,
    NotificationTemplateLanguageRequest,
    UpdateNotificationTemplateLanguageRequest,
} from '../types/request/notification';
import {
    AuthWithBody,
    BodyRequest,
    QueryRequest
} from '../types/request/base';
import { ResponseHelper } from '../utils/response';
import { AppError } from '../utils/AppError';
import {
    NOTIFICATION_SETTING_KEYS,
    EMAIL_SETTING_KEYS,
    SETTING_CATEGORIES,
    DEFAULT_VALUES,
    EMAIL_SETTING_DESCRIPTIONS,
} from '../constant/notification.constant';
import { extractListQueryParams } from '../utils/parser';
import { GetNotificationTemplateResponse } from '../types/response/notification';
import { CREATED_BY, DATA_TYPE } from '../constant/common.constant';
import { STATUS } from '../constant';

export const configureNotificationSetting = async (
    req: AuthWithBody<ConfigureNotificationSettingRequest>
): Promise<NotificationSettingResponse> => {
    const { notificationType, maxRetry, maxRetentionDays, isEnabled } = req.body;

    const enabledValue = isEnabled ?? DEFAULT_VALUES.IS_ENABLED;
    
    try {
        await notificationDb.upsertNotificationSetting({
            notificationType,
            settingKey: NOTIFICATION_SETTING_KEYS.MAX_NOTIFICATION_RETRY,
            settingValue: String(maxRetry),
            isEnabled: enabledValue
        });
        await notificationDb.upsertNotificationSetting({
            notificationType,
            settingKey: NOTIFICATION_SETTING_KEYS.MAX_NOTIFICATION_RETENTION_DAYS,
            settingValue: String(maxRetentionDays),
            isEnabled: enabledValue
        });
        await notificationDb.upsertNotificationSetting({
            notificationType,
            settingKey: NOTIFICATION_SETTING_KEYS.IS_NOTIFICATION_ENABLED,
            settingValue: String(enabledValue),
            isEnabled: enabledValue
        });

        return ResponseHelper.success(
            {
                notificationType,
                settingKey: NOTIFICATION_SETTING_KEYS.IS_NOTIFICATION_ENABLED,
                settingValue: String(enabledValue),
                isEnabled: enabledValue
            },
            'Cài đặt thành công',
            'NOTIFICATION_SETTING_CONFIGURED',
            200
        );
    } catch (error: any) {
        console.error("Backend error:", error);
        throw new AppError('Lỗi khi cài đặt thông báo: ' + error.message, 500);
    }
};

export const getNotificationSetting = async (
    req: BodyRequest<GetNotificationSettingRequest>
): Promise<GetNotificationSettingResponse> => {
    const { notificationType } = req.body;
    
    try {
        const settings = await notificationDb.getNotificationSettingsByType(notificationType);
        
        const config = {
            notificationType,
            maxRetry: DEFAULT_VALUES.MAX_RETRY,
            maxRetentionDays: DEFAULT_VALUES.MAX_RETENTION_DAYS,
            isEnabled: DEFAULT_VALUES.IS_ENABLED
        };

        let hasSettings = false;

        settings.forEach(setting => {
            hasSettings = true;
            switch (setting.SettingKey) {
                case NOTIFICATION_SETTING_KEYS.MAX_NOTIFICATION_RETRY:
                    config.maxRetry = parseInt(setting.SettingValue || DEFAULT_VALUES.DEFAULT_STRING_VALUE);
                    break;
                case NOTIFICATION_SETTING_KEYS.MAX_NOTIFICATION_RETENTION_DAYS:
                    config.maxRetentionDays = parseInt(setting.SettingValue || DEFAULT_VALUES.DEFAULT_STRING_VALUE);
                    break;
                case NOTIFICATION_SETTING_KEYS.IS_NOTIFICATION_ENABLED:
                    config.isEnabled = setting.SettingValue === DEFAULT_VALUES.TRUE_STRING;
                    break;
            }
        });

        if (!hasSettings) {
            config.isEnabled = DEFAULT_VALUES.IS_ENABLED;
        }

        return ResponseHelper.success(
            config,
            'Lấy cấu hình thông báo thành công',
            'NOTIFICATION_SETTING_RETRIEVED',
            200
        );
    } catch (error: any) {
        console.error("Backend get error:", error);
        throw new AppError('Lỗi khi lấy cấu hình thông báo: ' + error.message, 500);
    }
};

export const configureEmailSettings = async (
    req: AuthWithBody<ConfigureEmailSettingsRequest>
): Promise<EmailConfigResponse> => {
    const { host, port, email, password } = req.body;
    
    try {
        await notificationDb.upsertGlobalSetting({
            settingKey: EMAIL_SETTING_KEYS.EMAIL_HOST,
            settingValue: host,
            dataType: DATA_TYPE.STRING,
            description: EMAIL_SETTING_DESCRIPTIONS.EMAIL_HOST,
            category: SETTING_CATEGORIES.EMAIL_CONFIG
        });
        
        await notificationDb.upsertGlobalSetting({
            settingKey: EMAIL_SETTING_KEYS.EMAIL_PORT,
            settingValue: String(port),
            dataType: DATA_TYPE.NUMBER,
            description: EMAIL_SETTING_DESCRIPTIONS.EMAIL_PORT,
            category: SETTING_CATEGORIES.EMAIL_CONFIG
        });
        
        await notificationDb.upsertGlobalSetting({
            settingKey: EMAIL_SETTING_KEYS.EMAIL_ADDRESS,
            settingValue: email,
            dataType: DATA_TYPE.STRING,
            description: EMAIL_SETTING_DESCRIPTIONS.EMAIL_ADDRESS,
            category: SETTING_CATEGORIES.EMAIL_CONFIG
        });
        
        await notificationDb.upsertGlobalSetting({
            settingKey: EMAIL_SETTING_KEYS.EMAIL_PASSWORD,
            settingValue: password,
            dataType: DATA_TYPE.STRING,
            description: EMAIL_SETTING_DESCRIPTIONS.EMAIL_PASSWORD,
            category: SETTING_CATEGORIES.EMAIL_CONFIG
        });

        return ResponseHelper.success(
            {
                host,
                port,
                email,
                password: password,
            },
            'Cấu hình email thành công',
            'EMAIL_CONFIG_SUCCESS',
            200
        );
    } catch (error: any) {
        throw new AppError('Lỗi khi cấu hình email: ' + error.message, 500);
    }
};

export const getEmailSettings = async (): Promise<EmailConfigResponse> => {
    try {
        const settings = await notificationDb.getGlobalSettingsByCategory(SETTING_CATEGORIES.EMAIL_CONFIG);
        
        const emailConfig = {
            host: DEFAULT_VALUES.EMPTY_STRING,
            port: DEFAULT_VALUES.PORT,
            email: DEFAULT_VALUES.EMPTY_STRING,
            password: DEFAULT_VALUES.EMPTY_STRING
        };

        settings.forEach(setting => {
            switch (setting.SettingKey) {
                case EMAIL_SETTING_KEYS.EMAIL_HOST:
                    emailConfig.host = setting.SettingValue || DEFAULT_VALUES.EMPTY_STRING;
                    break;
                case EMAIL_SETTING_KEYS.EMAIL_PORT:
                    emailConfig.port = parseInt(setting.SettingValue || DEFAULT_VALUES.DEFAULT_STRING_VALUE);
                    break;
                case EMAIL_SETTING_KEYS.EMAIL_ADDRESS:
                    emailConfig.email = setting.SettingValue || DEFAULT_VALUES.EMPTY_STRING;
                    break;
                case EMAIL_SETTING_KEYS.EMAIL_PASSWORD:
                    emailConfig.password = setting.SettingValue || DEFAULT_VALUES.EMPTY_STRING;
                    break;
            }
        });

        return ResponseHelper.success(
            emailConfig,
            'Lấy cấu hình email thành công',
            'EMAIL_CONFIG_RETRIEVED',
            200
        );
    } catch (error: any) {
        throw new AppError('Lỗi khi lấy cấu hình email: ' + error.message, 500);
    }
};

export const getAllNotificationTemplate = async (
    req: QueryRequest<GetNotificationTemplateRequest>
): Promise<GetNotificationTemplateResponse> => {
    const { pagination, filters } = extractListQueryParams(req.query);
    const { data, total } = await notificationDb.findAllNotificationTemplate({
        ...filters,
        ...pagination,
    });
    return ResponseHelper.paginated(
        data,
        { ...pagination, total },
        'Notification templates retrieved successfully'
    );
};

export const createNotificationTemplateLanguage = async (
    req: AuthWithBody<NotificationTemplateLanguageRequest>
): Promise<NotificationTemplateLanguageResponse> => {
    if (!req.body || Object.keys(req.body).length === 0) {
        throw new AppError('Request body is empty or invalid', 400);
    }
    
    const result = await notificationDb.createNotifiacationTemplateLanguage(req.body);
    
    if (!result) {
        throw new AppError('Lỗi database: Không thể tạo bản ghi mới', 500);
    }
    
    const responseData = {
        Id: result.Id ? result.Id.toString() : '0',
        Name: result.Name || '',
        Type: result.Type || '',
        Subject: result.Subject || '',
        Body: result.Body || '',
        IsHtml: result.IsHtml || false,
        Status: result.Status || 'ACT',
        CreatedOn: result.CreatedOn || new Date(),
        CreatedBy: result.CreatedBy || 'system',
        ModifiedOn: result.ModifiedOn || new Date(),
        ModifiedBy: result.ModifiedBy || 'system',
        Note: result.Note || '',
        IsDefault: result.IsDefault || false,
        Language: result.Language || '',
        NotiCategory: result.NotiCategory || ''
    };

    return ResponseHelper.success(
        responseData, 
        'Mẫu thông báo đã được thêm ngôn ngữ mới!', 
        'NOTIFICATION_TEMPLATE_LANGUAGE_CREATED', 
        201
    );
};

export const updateNotificationTemplateLanguage = async (
    id: bigint,
    req: AuthWithBody<UpdateNotificationTemplateLanguageRequest>
): Promise<UpdateNotificationTemplateLanguageResponse> => {
    if (!req.body || Object.keys(req.body).length === 0) {
        throw new AppError('Request body is empty or invalid', 400);
    }
    
    const result = await notificationDb.updateNotifiacationTemplateLanguage(id, req.body);
    
    if (!result) {
        throw new AppError('Lỗi database: Không thể cập nhật bản ghi', 500);
    }
    
    const responseData = {
        Id: result.Id ? result.Id.toString() : '0',
        Name: result.Name || '',
        Type: result.Type || '',
        Subject: result.Subject || '',
        Body: result.Body || '',
        IsHtml: result.IsHtml || false,
        Status: result.Status || STATUS.ACTIVE,
        CreatedOn: result.CreatedOn || new Date(),
        CreatedBy: result.CreatedBy || CREATED_BY.SYSTEM,
        ModifiedOn: result.ModifiedOn || new Date(),
        ModifiedBy: result.ModifiedBy || CREATED_BY.SYSTEM,
        Note: result.Note || '',
        IsDefault: result.IsDefault || false,
        Language: result.Language || '',
        NotiCategory: result.NotiCategory || ''
    };

    return ResponseHelper.success(
        responseData, 
        'Mẫu thông báo đã được cập nhật ngôn ngữ mới!', 
        'NOTIFICATION_TEMPLATE_LANGUAGE_UPDATED', 
        200
    );
};

export async function deleteNotificationTemplate(id: bigint) {
    const result = await notificationDb.deleteNotificationTemplate(id);
    
    if (!result) {
        throw new AppError('Template thông báo không tồn tại hoặc đã được xóa', 404);
    }

    return ResponseHelper.success(
        null,
        'Template thông báo đã được xóa thành công',
        'NOTIFICATION_TEMPLATE_DELETED',
        200
    );
}

export async function getNotificationTemplateLanguage(id: bigint): Promise<NotificationTemplateLanguageResponse> {
    const result = await notificationDb.getNotificationTemplateLanguage(id);
    
    if (!result) {
        throw new AppError('Template thông báo không tồn tại', 404);
    }

    const responseData = {
        Id: result.Id ? result.Id.toString() : '0',
        Name: result.Name || '',
        Type: result.Type || '',
        Subject: result.Subject || '',
        Body: result.Body || '',
        IsHtml: result.IsHtml || false,
        Status: result.Status || STATUS.ACTIVE,
        CreatedOn: result.CreatedOn || new Date(),
        CreatedBy: result.CreatedBy || CREATED_BY.SYSTEM,
        ModifiedOn: result.ModifiedOn || new Date(),
        ModifiedBy: result.ModifiedBy || CREATED_BY.SYSTEM,
        Note: result.Note || '',
        IsDefault: result.IsDefault || false,
        Language: result.Language || '',
        NotiCategory: result.NotiCategory || ''
    };

    return ResponseHelper.success(
        responseData,
        'Lấy thông tin template thông báo thành công',
        'NOTIFICATION_TEMPLATE_LANGUAGE_RETRIEVED',
        200
    );
}

export const getLanguageOptions = async () => {
    const languageOptions = await notificationDb.getLanguageOptions();
    
    return ResponseHelper.success(
        languageOptions,
        'Lấy danh sách ngôn ngữ thành công',
        'LANGUAGE_OPTIONS_RETRIEVED',
        200
    );
};

