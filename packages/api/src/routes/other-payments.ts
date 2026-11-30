import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { getOtherPayChain, putOtherPayChain } from "../otherpay/chain";
import { createOtherPayment } from "../otherpay/create";
import {
  attachStatementLine,
  declineOtherPayment,
  downloadOtherPaymentFile,
  getOtherPayment,
  listOtherPayments,
  recordOtherPayment,
  signOffOtherPayment,
  voidOtherPayment,
} from "../otherpay/flow";

/** Other payments (LEDGER 24ba): NOT A PAYROLL. Owner and HR only. */
export function registerOtherPaymentRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getOtherPaymentChain", getOtherPayChain);
  register(app, deps, "putOtherPaymentChain", putOtherPayChain);
  register(app, deps, "listOtherPayments", listOtherPayments);
  register(app, deps, "createOtherPayment", createOtherPayment);
  register(app, deps, "getOtherPayment", getOtherPayment);
  register(app, deps, "signOffOtherPayment", signOffOtherPayment);
  register(app, deps, "declineOtherPayment", declineOtherPayment);
  register(app, deps, "voidOtherPayment", voidOtherPayment);
  register(app, deps, "recordOtherPayment", recordOtherPayment);
  register(app, deps, "attachOtherPaymentStatementLine",
    attachStatementLine);
  register(app, deps, "downloadOtherPaymentFile",
    downloadOtherPaymentFile);
}
