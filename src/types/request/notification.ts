import { CodeStatus } from "../../constant/excel.constant";
import { BaseListRequest } from "./base";

export interface ConfigureNotificationSettingRequest {
    notificationType: string;
    maxRetry: number;
    maxRetentionDays: number;
    isEnabled?: boolean;
}

export interface GetNotificationSettingRequest {
    notificationType: string;
}

export interface ConfigureEmailSettingsRequest {
    host: string;
    port: number;
    email: string;
    password: string;
} 

export interface GetNotificationTemplateRequest extends BaseListRequest {
    status?: CodeStatus;
    Type?: string;
    NotiCategory?: string;
    Language?: string;
}

export interface DeleteNotificationTemplateRequest {
    id: bigint;
}

export interface NotificationTemplateLanguageRequest {
    Id: bigint,
    Name: string;
    Type: string,
    Subject: string,
    Body: string,
    IsHtml: boolean,
    Status: CodeStatus,
    CreatedBy: string,
    CreatedOn: Date,
    Note: string,
    IsDefault: boolean,
    Language: string,
    NotiCategory: string,
}

export interface UpdateNotificationTemplateLanguageRequest {
    Subject?: string,
    Body?: string,
    IsHtml?: boolean,
    Note?: string,
    Language?: string,
}
