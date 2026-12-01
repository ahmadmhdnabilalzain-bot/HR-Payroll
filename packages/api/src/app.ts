import { Hono, type MiddlewareHandler } from "hono";
import { routePath } from "hono/route";
import type { AppDeps } from "./deps";
import type { App, Env } from "./http/context";
import { ApiError, toErrorResponse } from "./http/errors";
import { defaultBodyLimit } from "./http/body-limit";
import { logRequest } from "./http/log";
import { reportServerError } from "@payroll/monitor/node";
import { securityHeaders } from "./http/security-headers";
import { registerAuthRoutes } from "./routes/auth";
import { registerRecoveryRoutes } from "./routes/auth-recovery";
import { registerCompanyRoutes } from "./routes/company";
import { registerBiRoutes } from "./routes/bi";
import { registerTenantRoutes } from "./routes/tenant";
import { registerDepartmentRoutes } from "./routes/departments";
import { registerEmployeeRoutes } from "./routes/employees";
import { registerLeaveRoutes } from "./routes/leave";
import { registerAttendanceRoutes } from "./routes/attendance";
import { registerOtherPaymentRoutes } from "./routes/other-payments";
import { wireCorrectionPorts } from "./payroll/correction-wiring";
import { registerPayCorrectionRoutes } from "./routes/pay-corrections";
import { registerPayRunRoutes } from "./routes/pay-runs";
import { registerSifRoutes } from "./routes/sif";
import { registerPaymentRoutes } from "./routes/payments";
import { registerAuditRoutes } from "./routes/audit";
import { registerUserRoutes } from "./routes/users";
import { registerTimeRoutes } from "./routes/time-index";
import { registerHrRoutes } from "./routes/hr";
import { registerMessagingRoutes } from "./messaging-channel/register";
import { registerPrivacyRoutes } from "./privacy-removal/register";
import { registerMonitorRoutes } from "./routes/monitor";
import { registerWarningRoutes } from "./routes/warnings";
import { registerProRoutes } from "./routes/pro";
import {
  DEFAULT_SUBJECTS,
  registerExpenseApp,
  type ExpenseAppOpts,
} from "./expense-app";
import { handlerMap } from "./approvals/subjects";
import { registerChannelApp } from "./channel-app";
import { registerDocumentApp } from "./document-app";
import { registerCrmRoutes } from "./routes/crm";
import { registerHelpdeskRoutes } from "./routes/helpdesk";
import { registerSecurityRoutes } from "./routes/security";

function internalLine(err: unknown): Record<string, unknown> {
  const e = err as { name?: unknown; code?: unknown };
  return { level: "error", error: String(e?.name ?? "unknown"),
    code: typeof e?.code === "string" ? e.code : null };
}

/** Request id on every response and one log line per request. */
function requestMiddleware(deps: AppDeps): MiddlewareHandler<Env> {
  return async (c, next) => {
    const start = deps.now().getTime();
    const requestId = deps.newId();
    c.set("requestId", requestId);
    c.set("routeId", null);
    c.set("companyId", null);
    c.set("userId", null);
    await next();
    c.res.headers.set("X-Request-Id", requestId);
    logRequest(deps.log, { requestId, method: c.req.method,
      routeId: c.get("routeId"), status: c.res.status,
      ms: deps.now().getTime() - start, companyId: c.get("companyId"),
      userId: c.get("userId") });
  };
}

/** The HTTP app. Every route comes from the contract's ROUTES table. */
export function createApp(deps: AppDeps, opts: ExpenseAppOpts = {}): App {
  const app = new Hono<Env>();
  app.use("*", securityHeaders());
  app.use("*", requestMiddleware(deps));
  app.use("*", defaultBodyLimit());
  app.onError((err, c) => {
    const r = toErrorResponse(err, c.get("requestId"));
    if (r.status >= 500) {
      deps.log({ requestId: c.get("requestId"), ...internalLine(err) });
      reportServerError(err, { requestId: c.get("requestId"),
        route: routePath(c, -1), routeId: c.get("routeId"),
        userId: c.get("userId") });
    }
    const wait = (err as { retryAfterSeconds?: unknown }).retryAfterSeconds;
    if (typeof wait === "number") c.header("Retry-After", String(wait));
    return c.json(r.body, r.status as 500);
  });
  app.notFound((c) => {
    const r = toErrorResponse(new ApiError("NOT_FOUND"), c.get("requestId"));
    return c.json(r.body, 404);
  });
  registerAuthRoutes(app, deps);
  registerRecoveryRoutes(app, deps);
  registerCompanyRoutes(app, deps);
  registerTenantRoutes(app, deps);
  registerUserRoutes(app, deps);
  registerEmployeeRoutes(app, deps);
  registerDepartmentRoutes(app, deps);
  registerLeaveRoutes(app, deps);
  registerAttendanceRoutes(app, deps);
  registerPayRunRoutes(app, deps);
  wireCorrectionPorts();
  registerPayCorrectionRoutes(app, deps);
  registerSifRoutes(app, deps);
  registerPaymentRoutes(app, deps);
  registerOtherPaymentRoutes(app, deps);
  registerAuditRoutes(app, deps);
  registerTimeRoutes(app, deps);
  registerHrRoutes(app, deps);
  registerMonitorRoutes(app, deps);
  registerProRoutes(app, deps);
  registerExpenseApp(app, deps, opts);
  registerDocumentApp(app, deps);
  registerBiRoutes(app, deps);
  registerWarningRoutes(app, deps);
  registerMessagingRoutes(app, deps);
  registerPrivacyRoutes(app, deps);
  registerCrmRoutes(app, deps);
  registerHelpdeskRoutes(app, deps);
  registerSecurityRoutes(app, deps);
  registerChannelApp(app, deps,
    handlerMap(opts.subjects ?? DEFAULT_SUBJECTS));
  return app;
}
