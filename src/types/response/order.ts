import { BaseResponse, PageResponse } from "./base";

export type OrderItem = {
    id: string;
    productId: string | null;
    productCode: string | null;
    productName: string | null;
    quantity: number | string | null;
    priceBT: number | string | null;
    totalBT: number | string | null;
    discountType: string | null;
    discountBT: number | string | null;
    tax: number | string | null;
    totalAT: number | string | null;
    note: string | null;
    status: string | null;
}

export type Order = {
    id: string;
    customerId: string;
    employeeId: string;
    orderDate: Date;
    channel: string;
    shopId: string;
    freight: string;
    subtotalBT: string;
    discountBT: string;
    discountType: string | null;
    discountId: string;
    totalTax: string;
    totalAT: string;
    currency: string;
    note: string;
    status: string;
    shippingStatus: string;
    paymentStatus: string;
    createdOn: Date;
    createdBy: string;
    modifiedOn: Date | null;
    modifiedBy: string | null;
    items?: OrderItem[];
}

          
export type GetAllOrdersResponse = PageResponse<Order>;
export type GetOrderDetailResponse = BaseResponse<Order | null>;
