import prisma from "../config/prisma.config";
export const findOrderDetailByPromotionId = async (
  id: string,
  type: string = "Promotion"
) => {
  return await prisma.order_detail.findFirst({
    where: {
      DiscountType: type,
      DiscountId: BigInt(id),
    },
  });
};
