export type PaymentProviderCode = "stripe" | "paypal";

export type BillingCheckoutPayload = {
  documentId: string;
  provider: PaymentProviderCode;
};

export type BillingCheckoutResponse = {
  paymentId: string;
  documentId: string;
  unlocked: boolean;
  provider: PaymentProviderCode;
  amountCents: number;
  currency: string;
  stripe?: {
    publishableKey: string | null;
    clientSecret: string | null;
  };
  paypal?: {
    orderId: string | null;
    approveUrl: string | null;
  };
};

export type BillingStatus = "pending" | "requires_action" | "succeeded" | "failed" | "canceled" | "refunded";

export type DocumentAccessSnapshot = {
  unlocked: boolean;
  status: BillingStatus | null;
  paymentId: string | null;
  provider: PaymentProviderCode | null;
};

