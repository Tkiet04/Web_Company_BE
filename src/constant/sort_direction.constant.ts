import { Prisma } from "@prisma/client";

export const SORT_DIRECTION = {
    ASC: 'asc' as const,
    DESC: 'desc' as const,
} satisfies Record<string, Prisma.SortOrder>;
