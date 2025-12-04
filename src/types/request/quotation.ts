export type CreateQuotationData = {
  customerId: string;
  quotationDate: Date;
  channel: string;
  shopId: string;
  freight?: number;
  note?: string;
  discountId?: string;
  currency?: string;
  createdBy: string;
};

export type CreateQuotationDetailData = {
  quotationId: string;
  productId: string;
  quantity: number;
  priceBT: number;
  isCombo?: boolean;
  discountType: string;
  discountId: string;
  taxPercent: number; // e.g., 10 for 10%
  note?: string;
  createdBy: string;
};
