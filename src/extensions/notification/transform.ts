import { NotificationTemplate } from "../../types/response/notification";

export const transformNotificationResponse = (template: {
    Id: bigint;
    Name: string | null;
    Type: string | null;
    Subject: string | null;
    Body: string | null;
    IsHtml: boolean | null;
    Status: string | null;
    CreatedOn: Date | null;
    CreatedBy: string | null;
    ModifiedOn: Date | null;
    ModifiedBy: string | null;
    Note: string | null;
    IsDefault: boolean | null;
    Language: string | null;
    NotiCategory: string | null;
    DisplayAs: string | null;
    TypeDisplayAs: string | null;
    CategoryDisplayAs: string | null;
}): NotificationTemplate => {
    return {
        Id: template.Id.toString(),
        Name: template.Name || undefined,
        Type: template.Type || undefined,
        Subject: template.Subject || undefined,
        Body: template.Body || undefined,
        IsHtml: template.IsHtml || undefined,
        Status: template.Status || undefined,
        CreatedOn: template.CreatedOn || undefined,
        CreatedBy: template.CreatedBy || undefined,
        ModifiedOn: template.ModifiedOn || undefined,
        ModifiedBy: template.ModifiedBy || undefined,
        Note: template.Note || undefined,
        IsDefault: template.IsDefault || undefined,
        Language: template.Language || undefined,
        NotiCategory: template.NotiCategory || undefined,
        DisplayAs: template.DisplayAs || undefined,
        TypeDisplayAs: template.TypeDisplayAs || undefined,
        CategoryDisplayAs: template.CategoryDisplayAs || undefined,
    };
};
