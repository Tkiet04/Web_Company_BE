import { BaseResponse } from "./base";

export interface NotificationSettingData {
    notificationType: string;
    settingKey: string;
    settingValue: string;
    isEnabled: boolean;
}

export interface GetNotificationSettingData {
    notificationType: string;
    maxRetry: number;
    maxRetentionDays: number;
    isEnabled: boolean;
}

export interface EmailConfigData {
    host: string;
    port: number;
    email: string;
    password: string;
}

export interface NotificationTemplate {
    Id: string; 
    Name?: string;
    Type?: string;
    Subject?: string;
    Body?: string;
    IsHtml?: boolean;
    Status?: string;
    CreatedOn?: Date;
    CreatedBy?: string;
    ModifiedOn?: Date;
    ModifiedBy?: string;
    Note?: string;
    IsDefault?: boolean;
    Language?: string;  
    NotiCategory?: string;
    DisplayAs?: string;
    TypeDisplayAs?: string;
    CategoryDisplayAs?: string;
}

export interface NotificationTemplateLanguageResponse extends BaseResponse<NotificationTemplate> {}
export interface UpdateNotificationTemplateLanguageResponse extends BaseResponse<NotificationTemplate> {}
export interface DeleteNotificationTemplateResponse extends BaseResponse<null> {}
export interface GetNotificationTemplateResponse extends BaseResponse<NotificationTemplate[]> {}
export interface NotificationSettingResponse extends BaseResponse<NotificationSettingData> {}
export interface EmailConfigResponse extends BaseResponse<EmailConfigData> {}
export interface GetNotificationSettingResponse extends BaseResponse<GetNotificationSettingData> {}