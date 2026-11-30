import {
  AlertRuleSet,
  AlertRulesPut,
  ErrorGroupDetail,
  ErrorGroupList,
  ErrorReportAccepted,
  ErrorReportCreate,
  FingerprintParams,
  UptimeStatus,
} from "./monitor";
import { ALL_ROLES, IT, ten, type RouteDef } from "./route-def";

/**
 * Error monitoring and uptime (24al, 24cy). Anyone signed in to the
 * company may send a scrubbed report; only the IT seat reads the
 * groups, the uptime record and the alert rules, and changes the rules
 * with a code check. `/healthz` and `/readyz` are not here: they answer
 * before the app, without sign-in (see `HEALTH_PROBES`).
 */
export const MONITOR_ROUTES: readonly RouteDef[] = [
  ten([...ALL_ROLES, ...IT], { id: "reportError", method: "POST",
    path: "/v1/monitor/errors", body: ErrorReportCreate,
    response: ErrorReportAccepted, status: 201 }),
  ten(IT, { id: "listErrorGroups", method: "GET",
    path: "/v1/monitor/errors", response: ErrorGroupList }),
  ten(IT, { id: "getErrorGroup", method: "GET",
    path: "/v1/monitor/errors/{fingerprint}", params: FingerprintParams,
    response: ErrorGroupDetail }),
  ten(IT, { id: "getAlertRules", method: "GET",
    path: "/v1/monitor/alert-rules", response: AlertRuleSet }),
  ten(IT, { id: "putAlertRules", method: "PUT",
    path: "/v1/monitor/alert-rules", body: AlertRulesPut,
    response: AlertRuleSet, mfa: true }),
  ten(IT, { id: "getUptime", method: "GET", path: "/v1/monitor/uptime",
    response: UptimeStatus }),
];

/**
 * The two uptime probes, documented beside the table but served
 * outside it (`withHealth` answers them before the app, no sign-in,
 * no company data). Spec: docs/specs/uptime-probes.md.
 */
export const HEALTH_PROBES = [
  { id: "healthz", path: "/healthz", statuses: [200],
    description: "The process is up. Does no work; 200 while the " +
      "process answers." },
  { id: "readyz", path: "/readyz", statuses: [200, 503],
    description: "The database answers: 200, else 503. The database " +
      "is asked at most once every five seconds, whatever the call " +
      "rate." },
] as const;
