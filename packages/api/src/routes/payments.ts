import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getPaymentChannel,
  putPaymentChannel,
} from "../payments/channel-setting";
import { getPayment, submitPayment } from "../payments/send";

/** The payment channel and the send of an issued file (LEDGER 24cb). */
export function registerPaymentRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getPaymentChannel", getPaymentChannel);
  register(app, deps, "putPaymentChannel", putPaymentChannel);
  register(app, deps, "submitPayment", submitPayment);
  register(app, deps, "getPayment", getPayment);
}
