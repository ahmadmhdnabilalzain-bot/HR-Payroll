import { z } from "zod";

/**
 * Error monitoring and uptime (LEDGER 24al, 24cy). A report is already
 * scrubbed by the sender: no names, contact data, ids or amounts. The
 * shapes here are strict, and the server checks again that scrubbing
 * would change nothing (MONITOR_REPORT_HAS_DATA otherwise).
 */
const Hex16 = z.string().regex(/^[0-9a-f]{16}$/);
const Iso = z.string().regex(
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/);
const Seat = z.string().regex(/^[a-z][a-z0-9_-]{0,31}$/);
/** A route pattern: lower-case words and `:id`, never a value. */
const RoutePattern = z.string().max(300)
  .regex(/^\/(?:(?:[a-z]{1,20}|v\d{1,2}|:id|\*)(?:\/|$))*$/);

export const ErrorReportCreate = z.strictObject({
  fingerprint: Hex16,
  message: z.string().min(1).max(500),
  route: RoutePattern,
  release: z.string().max(40)
    .regex(/^(?:[0-9a-f]{7,40}|v?\d{1,3}(?:\.\d{1,3}){1,2}|demo|unknown)$/),
  tenant: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
  userHash: Hex16,
  seat: Seat,
  at: Iso,
  count: z.number().int().min(1).max(10000),
});
export type ErrorReportCreate = z.infer<typeof ErrorReportCreate>;

export const MonitorNotify = z.strictObject({
  kind: z.enum(["seat", "role"]),
  id: Seat,
});

export const FiredAlert = z.object({
  ruleId: z.string(),
  fingerprint: Hex16,
  notify: MonitorNotify,
  reason: z.enum(["threshold", "new"]),
  total: z.number().int(),
});

export const ErrorReportAccepted = z.object({
  id: z.uuid(),
  fingerprint: Hex16,
  alerts: z.array(FiredAlert),
});

export const ErrorGroup = z.object({
  fingerprint: Hex16,
  message: z.string(),
  firstSeen: Iso,
  lastSeen: Iso,
  count: z.number().int(),
  reports: z.number().int(),
  seats: z.array(z.string()),
  routes: z.array(z.string()),
  releases: z.array(z.string()),
  people: z.number().int(),
});

export const ErrorGroupList = z.object({ items: z.array(ErrorGroup) });

export const StoredErrorReport = ErrorReportCreate.extend({
  id: z.uuid(),
  receivedAt: Iso,
});

export const ErrorGroupDetail = z.object({
  group: ErrorGroup,
  /** The newest reports of the group, newest first (at most 50). */
  recent: z.array(StoredErrorReport),
});

export const FingerprintParams = z.object({ fingerprint: Hex16 });

const RuleId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/);
const RuleBase = {
  id: RuleId,
  name: z.string().trim().min(1).max(80),
  notify: MonitorNotify,
  enabled: z.boolean(),
};

export const AlertRule = z.discriminatedUnion("kind", [
  z.strictObject({ ...RuleBase, kind: z.literal("threshold"),
    count: z.number().int().min(1).max(10000),
    minutes: z.number().int().min(1).max(1440) }),
  z.strictObject({ ...RuleBase, kind: z.literal("new") }),
]);
export type AlertRule = z.infer<typeof AlertRule>;

export const AlertRulesPut = z.strictObject({
  /** The version being replaced (0 for the first set). */
  expectedVersion: z.number().int().min(0),
  rules: z.array(AlertRule).max(20),
});
export type AlertRulesPut = z.infer<typeof AlertRulesPut>;

export const AlertRuleSet = z.object({
  /** 0 until the first set is signed. */
  version: z.number().int().min(0),
  signedBy: z.uuid().nullable(),
  signedAt: Iso.nullable(),
  rules: z.array(AlertRule),
});

export const UptimeCheck = z.object({
  at: Iso,
  target: z.enum(["healthz", "readyz"]),
  ok: z.boolean(),
});

export const UptimeStatus = z.object({
  status: z.enum(["up", "down", "unknown"]),
  lastCheck: Iso.nullable(),
  checks: z.number().int(),
  upChecks: z.number().int(),
  upPercent: z.string(),
  incidents: z.array(z.object({ from: Iso, to: Iso.nullable(),
    checks: z.number().int() })),
  history: z.array(UptimeCheck),
});

/** The body of `GET /healthz` and `GET /readyz` (outside ROUTES). */
export const HealthProbe = z.object({
  status: z.enum(["ok", "fail"]),
  build: z.string(),
});
