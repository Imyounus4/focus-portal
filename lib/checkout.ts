import type { PRO_CURRENCY } from "./plans";

export type CheckoutOrder = {
  orderId: string;
  amount: number;
  currency: typeof PRO_CURRENCY;
  keyId: string;
};

export type CheckoutResponse = CheckoutOrder | { error: string };
