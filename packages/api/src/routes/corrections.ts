import type { PayCorrectionCreate } from "@payroll/contract";
import type { SubjectHandlers } from "../approvals/subjects";
import { createCorrection } from "../corrections/create";
import {
  cancelCorrection,
  downloadDelta,
  getCorrection,
  listCorrections,
} from "../corrections/service";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";

type CreateCtx = ReqCtx<PayCorrectionCreate, unknown, { id: string },
  { "idempotency-key": string }>;

export function registerCorrectionRoutes(app: App, deps: AppDeps,
  handlers: SubjectHandlers): void {
  register(app, deps, "createCorrection", (ctx: CreateCtx) =>
    createCorrection(ctx, ctx.headers["idempotency-key"], handlers));
  register(app, deps, "listCorrections", listCorrections);
  register(app, deps, "getCorrection", getCorrection);
  register(app, deps, "cancelCorrection", cancelCorrection);
  register(app, deps, "downloadCorrectionDelta", downloadDelta);
}
