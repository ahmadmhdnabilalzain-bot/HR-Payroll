import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { listKeys, revokeKey, rotateKey } from "../verify/keys";
import { payslipPdf } from "../verify/payslip-pdf";
import { verifyToken } from "../verify/seal";

export function registerVerifyRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "verifyPayslip", verifyToken);
  register(app, deps, "downloadPayslipPdf", payslipPdf);
  register(app, deps, "listVerificationKeys", listKeys);
  register(app, deps, "rotateVerificationKey", rotateKey);
  register(app, deps, "revokeVerificationKey", revokeKey);
}
