import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createPayCorrection,
  declinePayCorrection,
  getPayCorrection,
  listPayCorrections,
  signOffPayCorrection,
  voidPayCorrection,
} from "../payroll/pay-corrections";

/** Pay corrections after sign-off (spec 7a). Owner and HR. */
export function registerPayCorrectionRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "createPayCorrection", createPayCorrection);
  register(app, deps, "listPayCorrections", listPayCorrections);
  register(app, deps, "getPayCorrection", getPayCorrection);
  register(app, deps, "signOffPayCorrection", signOffPayCorrection);
  register(app, deps, "declinePayCorrection", declinePayCorrection);
  register(app, deps, "voidPayCorrection", voidPayCorrection);
}
