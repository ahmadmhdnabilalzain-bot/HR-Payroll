import type { z } from "zod";
import { Payment, PaymentChannelSetting } from "./payment";

/** The payment channel's named schemas (LEDGER 24cb). */
export const PAYMENT_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  PaymentChannelSetting,
  PaymentSend: Payment,
};
