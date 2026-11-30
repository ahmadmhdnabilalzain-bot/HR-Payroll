import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getPaymentChannel,
  putPaymentChannel,
} from "../payments/channel-setting";
import {
  closeFile,
  getFileLife,
  issueFile,
  reconcileFile,
  recordFileResult,
} from "../payments/file-life";
import { getPayment, submitPayment } from "../payments/send";

/**
 * The payment channel and the send of an issued file (LEDGER 24cb),
 * and the file's life after it (spec 10.1).
 */
export function registerPaymentRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getPaymentChannel", getPaymentChannel);
  register(app, deps, "putPaymentChannel", putPaymentChannel);
  register(app, deps, "submitPayment", submitPayment);
  register(app, deps, "getPayment", getPayment);
  register(app, deps, "getFileLife", getFileLife);
  register(app, deps, "issueFile", issueFile);
  register(app, deps, "recordFileResult", recordFileResult);
  register(app, deps, "reconcileFile", reconcileFile);
  register(app, deps, "closeFile", closeFile);
}
