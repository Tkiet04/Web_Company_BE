import prisma from "../config/prisma.config";
import { STATUS } from "../constant";
import { generateId } from "../utils/id.generator";

export async function findActiveRolesByUserId(userId: string) {
  return prisma.user_role.findMany({
    where: { UserId: BigInt(userId), Status: STATUS.ACTIVE },
    select: { RoleId: true },
  });
}
export async function getRoleByName(name: string) {
  return await prisma.roles.findFirst({
    where: {
      Name: name,
    },
  });
}

export async function updateFirstRoleForUser(
  userId: bigint,
  newRoleId: bigint,
  createdBy: string
) {
  const userRole = await prisma.user_role.findFirst({
    where: { UserId: userId },
  });

  if (userRole) {
    return await prisma.user_role.update({
      where: {
        UserId_RoleId: {
          UserId: userRole.UserId,
          RoleId: userRole.RoleId,
        },
      },
      data: {
        RoleId: newRoleId,
        Status: STATUS.ACTIVE,
        ModifiedBy: null,
        ModifiedOn: null,
        CreatedBy: createdBy,
        CreatedOn: new Date(),
      },
    });
  } else {
    return await prisma.user_role.create({
      data: {
        Id: BigInt(generateId()),
        UserId: userId,
        RoleId: newRoleId,
        Status: "ACT",
        CreatedBy: createdBy,
        CreatedOn: new Date(),
      },
    });
  }
}
