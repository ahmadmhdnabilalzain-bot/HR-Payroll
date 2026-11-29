import {
  Payment,
  PaymentChannelInput,
  PaymentChannelSetting,
  SubmitPaymentInput,
} from "./payment";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

/**
 * The payment channel (LEDGER 24cb). Owner and HR read the setting and
 * the status of a send; the owner, with a recent code, changes the
 * channel. Owner and HR, with a recent code, send the issued file: a
 * run is sent once, and there is no cancel.
 */
export const PAYMENT_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getPaymentChannel", method: "GET",
    path: "/v1/payment-channel", response: PaymentChannelSetting }),
  ten(OWNER, { id: "putPaymentChannel", method: "PUT",
    path: "/v1/payment-channel", body: PaymentChannelInput,
    response: PaymentChannelSetting, mfa: true, recentMfa: true }),
  ten(PAYROLL, { id: "submitPayment", method: "POST",
    path: "/v1/pay-runs/{id}/payment", params: IdParams,
    body: SubmitPaymentInput, response: Payment, status: 201,
    mfa: true, recentMfa: true }),
  ten(PAYROLL, { id: "getPayment", method: "GET",
    path: "/v1/pay-runs/{id}/payment", params: IdParams,
    response: Payment }),
];
