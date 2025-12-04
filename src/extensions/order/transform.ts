export const transformOrderResponse = (order: any) => {
  return {
    id: order.Id?.toString() ?? "",
    customerId: order.CustomerId?.toString() ?? "",
    employeeId: order.EmployeeId?.toString() ?? "",
    orderDate: order.OrderDate,
    channel: order.Channel,
    shopId: order.ShopId?.toString() ?? "",
    freight: order.Freight,
    subtotalBT: order.SubtotalBT,
    discountBT: order.DiscountBT,
    discountType: order.DiscountType,
    discountId: order.DiscountId?.toString() ?? "",
    totalTax: order.TotalTax,
    totalAT: order.TotalAT,
    currency: order.Currency,
    note: order.Note,
    status: order.Status,
    shippingStatus: order.ShippingStatus,
    paymentStatus: order.PaymentStatus,
    createdOn: order.CreatedOn,
    createdBy: order.CreatedBy,
    modifiedOn: order.ModifiedOn,
    modifiedBy: order.ModifiedBy
  };
};
