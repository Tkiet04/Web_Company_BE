import prisma from "../config/prisma.config";

export const findById = async (salaryId: string) => {
  return await prisma.salary.findUnique({
    where: {
      Id: BigInt(salaryId),
    },
  });
};

export const findByCode = async (code: string) => {
  return await prisma.salary.findUnique({
    where: {
      Code: code,
    },
  });
};
