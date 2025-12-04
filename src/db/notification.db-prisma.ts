import prisma from "../config/prisma.config";
import { Prisma } from "@prisma/client";
import { NotificationTemplate } from "../types/response/notification";
import { GetNotificationTemplateRequest, NotificationTemplateLanguageRequest, UpdateNotificationTemplateLanguageRequest } from "../types/request/notification";
import { transformNotificationResponse } from "../extensions/notification/transform";
import { generateId } from "../utils/id.generator";
import { CREATED_BY, DEFAULT_PAGINATION, STATUS } from "../constant";

export async function getAllNotificationCodesByCodeTypeId(typeId: bigint = 1000002501n) {
    return await prisma.codes.findMany({
        where: {
            CodeTypeId: typeId,
            Status: STATUS.ACTIVE,
        }
    });
};

export async function getLanguageList(codeTypeId: bigint = 1000002559n) {
    return await prisma.codes.findMany({
        where: {
            CodeTypeId: codeTypeId,
            Status: STATUS.ACTIVE,
        },
        select: {
            Code: true,
            DisplayAs: true,
            Description: true,
            Sequence: true
        },
        orderBy: {
            Sequence: DEFAULT_PAGINATION.sortDirectionAsc
        }
    });
};

export async function getLanguageOptions() {
    const languages = await getLanguageList();
    return languages.map(lang => ({
        value: lang.Code,
        label: lang.DisplayAs || lang.Description || lang.Code
    }));
};

export async function upsertNotificationSetting({
    notificationType,
    settingKey,
    settingValue,
    isEnabled,
    createdBy = CREATED_BY.SYSTEM,
    modifiedBy = CREATED_BY.SYSTEM
}: {
    notificationType: string,
    settingKey: string,
    settingValue: string,
    isEnabled: boolean,
    createdBy?: string,
    modifiedBy?: string
}) {
    const newId = generateId();
    return await prisma.notification_setting.upsert({
        where: {
            UserId_NotificationType_Category: {
                UserId: 0n,
                NotificationType: notificationType,
                Category: settingKey
            }
        },
        update: {
            SettingKey: settingKey,
            SettingValue: settingValue,
            IsEnabled: isEnabled,
            ModifiedOn: new Date(),
            ModifiedBy: modifiedBy
        },
        create: {
            Id: BigInt(newId),
            UserId: 0n,
            NotificationType: notificationType,
            Category: settingKey,
            SettingKey: settingKey,
            SettingValue: settingValue,
            IsEnabled: isEnabled,
            CreatedOn: new Date(),
            CreatedBy: createdBy,
            ModifiedOn: new Date(),
            ModifiedBy: modifiedBy
        }
    });
};

export async function upsertGlobalSetting({
    settingKey,
    settingValue,
    dataType = 'string',
    description,
    category = 'EMAIL_CONFIG',
    createdBy = CREATED_BY.SYSTEM,
    modifiedBy = CREATED_BY.SYSTEM
}: {
    settingKey: string,
    settingValue: string,
    dataType?: string,
    description?: string,
    category?: string,
    createdBy?: string,
    modifiedBy?: string
}) {
    const newId = generateId();
    return await prisma.global_setting.upsert({
        where: {
            SettingKey: settingKey
        },
        update: {
            SettingValue: settingValue,
            DataType: dataType,
            Description: description,
            Category: category,
            ModifiedOn: new Date(),
            ModifiedBy: modifiedBy
        },
        create: {
            Id: BigInt(newId),
            SettingKey: settingKey,
            SettingValue: settingValue,
            DataType: dataType,
            Description: description,
            Category: category,
            IsEditable: true,
            CreatedOn: new Date(),
            CreatedBy: createdBy,
            ModifiedOn: new Date(),
            ModifiedBy: modifiedBy,
            Status: STATUS.ACTIVE
        }
    });
};

export async function getGlobalSettingByKey(settingKey: string) {
    return await prisma.global_setting.findFirst({
        where: {
            SettingKey: settingKey,
            Status: STATUS.ACTIVE
        }
    });
};

export async function getGlobalSettingsByCategory(category: string = 'EMAIL_CONFIG') {
    return await prisma.global_setting.findMany({
        where: {
            Category: category,
            Status: STATUS.ACTIVE
        }
    });
};

export async function getNotificationSettingsByType(notificationType: string) {
    return await prisma.notification_setting.findMany({
        where: {
            NotificationType: notificationType,
            UserId: 0n
        }
    });
};      

export const findAllNotificationTemplate = async (
    req: GetNotificationTemplateRequest
): Promise<{
    data: NotificationTemplate[];
    pageNum: number;
    pageSize: number;
    total: number;
}> => {
    const {
        pageNum = 1,
        pageSize = 10,
        search,
        sortBy = 'CreatedOn',
        sortDirection = 'desc',
        status,
        Type,
        NotiCategory,
        Language,
    } = req;

    let statusList: string[] | undefined = undefined;
    if (status) {
        statusList = status.split(',').map(s => s.trim());
    }

    const safeSortBy = sortBy || 'CreatedOn';
    const safeSortDirection = sortDirection || 'desc';
    const offset = (pageNum - 1) * pageSize;
    const limit = pageSize;

    const whereConditions: string[] = [`nt."Status" != 'DEL'`];

    if (statusList) {
        const statuses = statusList.map((s) => `'${s}'`).join(', ');
        whereConditions.push(`nt."Status" IN (${statuses})`);
    } else if (typeof status === 'string' && status.trim()) {
        whereConditions.push(`nt."Status" = '${status.trim()}'`);
    }

    if (search && search.trim()) {
        const searchTerm = search.trim().replace(/'/g, "''");
        whereConditions.push(`(
            LOWER(nt."Name") LIKE LOWER('%${searchTerm}%')
        )`);
    }

    if (Type && Type.trim()) {
        if (Type.includes(',')) {
            const typeList = Type.split(',').map(s => s.trim()).filter(s => s.length > 0);
            const types = typeList.map((s) => `'${s}'`).join(', ');
            whereConditions.push(`nt."Type" IN (${types})`);
        } else {
            whereConditions.push(`nt."Type" = '${Type.trim()}'`);
        }
    }

    if (NotiCategory && NotiCategory.trim()) {
        if (NotiCategory.includes(',')) {
            const categoryList = NotiCategory.split(',').map(s => s.trim()).filter(s => s.length > 0);
            const categories = categoryList.map((s) => `'${s}'`).join(', ');
            whereConditions.push(`nt."NotiCategory" IN (${categories})`);
        } else {
            whereConditions.push(`nt."NotiCategory" = '${NotiCategory.trim()}'`);
        }
    }

    if (Language && Language.trim()) {
        if (Language.includes(',')) {
            const languageList = Language.split(',').map(s => s.trim()).filter(s => s.length > 0);
            const languages = languageList.map((s) => `'${s}'`).join(', ');
            whereConditions.push(`nt."Language" IN (${languages})`);
        } else {
            whereConditions.push(`nt."Language" = '${Language.trim()}'`);
        }
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

    const notificationTemplatesRaw = await prisma.$queryRaw<
        {
            Id: bigint;
            Name: string | null;
            Type: string | null;
            Subject: string | null;
            Body: string | null;
            IsHtml: boolean | null;
            Status: string;
            CreatedOn: Date;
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
        }[]
    >(Prisma.sql`
        SELECT 
            nt."Id", nt."Name", nt."Type", nt."Subject", nt."Body",
            nt."IsHtml", nt."Status", nt."CreatedOn", nt."CreatedBy",
            nt."ModifiedOn", nt."ModifiedBy", nt."Note", nt."IsDefault",
            nt."Language", nt."NotiCategory", 
            c_lang."DisplayAs" as "DisplayAs",
            c_type."DisplayAs" as "TypeDisplayAs",
            c_category."DisplayAs" as "CategoryDisplayAs"
        FROM "identity"."notification_template" nt
        LEFT JOIN "identity"."codes" c_lang ON nt."Language" = c_lang."Code" 
            AND c_lang."CodeTypeId" = 1000002559 
            AND c_lang."Status" = 'ACT'
        LEFT JOIN "identity"."codes" c_type ON nt."Type" = c_type."Code"
            AND c_type."CodeTypeId" = 1000002501
            AND c_type."Status" = 'ACT'
        LEFT JOIN "identity"."codes" c_category ON nt."NotiCategory" = c_category."Code"
            AND c_category."CodeTypeId" = 1000002568
            AND c_category."Status" = 'ACT'
        ${Prisma.raw(whereClause)}
        ORDER BY nt."${Prisma.raw(safeSortBy)}" ${Prisma.raw(safeSortDirection)}
        LIMIT ${limit} OFFSET ${offset}
    `);

    const totalRaw = await prisma.$queryRawUnsafe<{ count: number }[]>(`
        SELECT COUNT(*)::int as count
        FROM "identity"."notification_template" nt
        ${whereClause}
    `);

    const total = totalRaw?.[0]?.count || 0;
    const data: NotificationTemplate[] = notificationTemplatesRaw.map(transformNotificationResponse);

    return { data, pageNum, pageSize, total };
};

export async function createNotifiacationTemplateLanguage(data: NotificationTemplateLanguageRequest) {
    const templateId = BigInt(data.Id);
    
    const existingTemplate = await prisma.notification_template.findUnique({
        where: { Id: templateId }
    });

    if (!existingTemplate) {
        throw new Error('Mẫu thông báo không tồn tại!');
    }

    const languageCode = await prisma.codes.findFirst({
        where: {
            Code: data.Language,
            CodeTypeId: 1000002559n,
            Status: 'ACT'
        }
    });

    if (!languageCode) {
        throw new Error(`Ngôn ngữ '${data.Language}' không tồn tại trong hệ thống`);
    }

    const existingLanguage = await prisma.notification_template.findFirst({
        where: {
            Name: existingTemplate.Name,
            Language: data.Language,
            Status: { not: STATUS.DELETED }
        }
    });

    if (existingLanguage) {
        throw new Error(`Ngôn ngữ '${languageCode.DisplayAs || data.Language}' đã có cho template '${existingTemplate.Name}'`);
    }

    const newId = generateId();

    await prisma.notification_template.create({
        data: {
            Id: BigInt(newId),
            Name: existingTemplate.Name,
            Type: existingTemplate.Type,
            NotiCategory: existingTemplate.NotiCategory,
            Subject: data.Subject,
            Body: data.Body,
            Note: data.Note,
            Language: data.Language,
            IsHtml: data.IsHtml || false,
            IsDefault: false, 
            Status: 'ACT', 
            CreatedOn: new Date(), 
            CreatedBy: 'system', 
            ModifiedOn: new Date(),
            ModifiedBy: 'system'
        }
    });
    
    return await getNotificationTemplateWithDisplayAs(BigInt(newId));
}

export async function updateNotifiacationTemplateLanguage(id: bigint, data: UpdateNotificationTemplateLanguageRequest) {
    const existingTemplate = await prisma.notification_template.findUnique({
        where: { Id: id }
    });

    if (!existingTemplate) {
        throw new Error('Template not found');
    }

    if (existingTemplate.Status === 'DEL') {
        throw new Error('Cannot update deleted template');
    }

    if (data.Language && data.Language !== existingTemplate.Language) {
        const existingLanguage = await prisma.notification_template.findFirst({
            where: {
                Name: existingTemplate.Name,
                Language: data.Language,
                Status: { not: 'DEL' },
                Id: { not: id }
            }
        });

        if (existingLanguage) {
            throw new Error(`Mẫu thông báo '${existingTemplate.Name}' cho ngôn ngữ '${data.Language}' đã tồn tại`);
        }
    }

    await prisma.notification_template.update({
        where: { Id: id },
        data: {
            Subject: data.Subject ?? existingTemplate.Subject,
            Body: data.Body ?? existingTemplate.Body,
            Note: data.Note ?? existingTemplate.Note,
            Language: data.Language ?? existingTemplate.Language,
            IsHtml: data.IsHtml ?? existingTemplate.IsHtml,
            ModifiedOn: new Date(),
            ModifiedBy: 'system'
        }
    });
    
    return await getNotificationTemplateWithDisplayAs(id);
}

export async function deleteNotificationTemplate(id: bigint) {
    const existing = await prisma.notification_template.findUnique({
        where: { Id: id }
    });

    if (!existing || existing.Status === 'DEL') {
        return null;
    }

    return await prisma.notification_template.update({
        where: { Id: id },
        data: { 
            Status: 'DEL',
            ModifiedOn: new Date()
        }
    });
}

export async function getNotificationTemplateLanguage(id: bigint) {
    return await getNotificationTemplateWithDisplayAs(id);
}

async function getNotificationTemplateWithDisplayAs(id: bigint) {
    const result = await prisma.$queryRaw<
        {
            Id: bigint;
            Name: string | null;
            Type: string | null;
            Subject: string | null;
            Body: string | null;
            IsHtml: boolean | null;
            Status: string;
            CreatedOn: Date;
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
        }[]
    >(Prisma.sql`
        SELECT 
            nt."Id", nt."Name", nt."Type", nt."Subject", nt."Body",
            nt."IsHtml", nt."Status", nt."CreatedOn", nt."CreatedBy",
            nt."ModifiedOn", nt."ModifiedBy", nt."Note", nt."IsDefault",
            nt."Language", nt."NotiCategory", 
            c_lang."DisplayAs" as "DisplayAs",
            c_type."DisplayAs" as "TypeDisplayAs",
            c_category."DisplayAs" as "CategoryDisplayAs"
        FROM "identity"."notification_template" nt
        LEFT JOIN "identity"."codes" c_lang ON nt."Language" = c_lang."Code" 
            AND c_lang."CodeTypeId" = 1000002559 
            AND c_lang."Status" = 'ACT'
        LEFT JOIN "identity"."codes" c_type ON nt."Type" = c_type."Code"
            AND c_type."CodeTypeId" = 1000002501
            AND c_type."Status" = 'ACT'
        LEFT JOIN "identity"."codes" c_category ON nt."NotiCategory" = c_category."Code"
            AND c_category."CodeTypeId" = 1000002568
            AND c_category."Status" = 'ACT'
        WHERE nt."Id" = ${id}
    `);
    
    return result[0] || null;
}

