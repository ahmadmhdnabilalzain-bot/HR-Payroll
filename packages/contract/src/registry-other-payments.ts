import type { z } from "zod";
import {
  OtherPayChain,
  OtherPayChainInput,
  OtherPayDeclineInput,
  OtherPaymentCreate,
  OtherPaymentFileText,
  OtherPaymentList,
  OtherPayment,
  OtherPayPaymentInput,
  OtherPayStatementInput,
} from "./other-payments";

/** The Other payments' named schemas (LEDGER 24ba). */
export const OTHER_PAY_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  OtherPayChain,
  OtherPayChainInput,
  OtherPayDeclineInput,
  OtherPaymentCreate,
  OtherPaymentFileText,
  OtherPaymentList,
  OtherPayment,
  OtherPayPaymentInput,
  OtherPayStatementInput,
};
