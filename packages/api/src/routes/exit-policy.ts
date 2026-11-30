import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getExitPolicy,
  putExitPolicy,
  putNoticeOverride,
} from "../exits/policy";
import {
  getSignature,
  recordSignature,
  undoSignature,
} from "../exits/signature";

/** Exit settings and the settlement signature (contract EXIT_POLICY). */
export function registerExitPolicyRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getExitPolicy", getExitPolicy);
  register(app, deps, "putExitPolicy", putExitPolicy);
  register(app, deps, "putExitNoticeOverride", putNoticeOverride);
  register(app, deps, "getExitSettlementSignature", getSignature);
  register(app, deps, "recordExitSettlementSignature", recordSignature);
  register(app, deps, "undoExitSettlementSignature", undoSignature);
}
