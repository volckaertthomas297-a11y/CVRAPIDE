export type BillingPlan = {
  id: string;
  code: string;
  name: string;
  priceCents: number;
  currency: string;
};

export type BillingCheckoutPayload = {
  planCode: string;
  provider: "stripe" | "paypal";
};
