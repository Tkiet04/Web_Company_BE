import logger from "../config/logger.config";
import prisma from "../config/prisma.config";
import bcrypt from "bcryptjs";
import { DEFAULT_PAGINATION, PERMISSION_TYPES } from "../constant";

export async function isPasswordReusedIn6Months(
  userId: string,
  newPassword: string
): Promise<boolean> {
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - 6);

  const passwordChanges = await prisma.audit_trail.findMany({
    where: {
      TableName: "users",
      RecordId: BigInt(userId),
      Action: PERMISSION_TYPES.UPDATE,
      ChangedFields: { contains: "PasswordHash" },
      CreatedOn: { gte: cutoffDate },
    },
    orderBy: { CreatedOn: DEFAULT_PAGINATION.sortDirectionDesc },
    select: { NewValues: true },
  });

  for (const historicHashes of passwordChanges) {
    if (!historicHashes.NewValues) continue;
    try {
      const newValues = JSON.parse(historicHashes.NewValues);
      const oldHashedPassword = newValues.PasswordHash;
      if (oldHashedPassword) {
        const isReused = await bcrypt.compare(newPassword, oldHashedPassword);
        if (!isReused) continue;
        return true;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.warn(
        `Không thể parse audit trail JSON - userId: ${userId}, error: ${errorMessage}`
      );
      continue;
    }
  }
  return false;
}
