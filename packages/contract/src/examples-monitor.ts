/** Fictional error monitoring examples (no person, no pay). */
const FP = "3fa85f6457174562";
const AT = "2026-11-30T08:00:00.000Z";
const LATER = "2026-11-30T09:15:00.000Z";
const ID = "7b1e0f84-0000-4000-8000-000000000e01";
const IT_USER = "7b1e0f84-0000-4000-8000-000000000e02";

const report = { fingerprint: FP,
  message: "Cannot read properties of undefined (reading 'lines')",
  route: "/pay/:id", release: "a1b2c3d", tenant: "zarqan-demo",
  userHash: "9c1f0e2d3b4a5968", seat: "hr", at: AT, count: 1 };

const group = { fingerprint: FP, message: report.message, firstSeen: AT,
  lastSeen: LATER, count: 4, reports: 3, seats: ["hr", "manager"],
  routes: ["/pay/:id"], releases: ["a1b2c3d"], people: 2 };

const rules = [
  { id: "new-error", name: "A new error", kind: "new",
    notify: { kind: "seat", id: "it" }, enabled: true },
  { id: "burst", name: "Five in ten minutes", kind: "threshold",
    count: 5, minutes: 10, notify: { kind: "role", id: "it" },
    enabled: true },
];

/** One valid example per monitoring schema. */
export const MONITOR_EXAMPLES: Readonly<Record<string, unknown>> = {
  ErrorReportCreate: report,
  ErrorReportAccepted: { id: ID, fingerprint: FP, alerts: [
    { ruleId: "new-error", fingerprint: FP,
      notify: { kind: "seat", id: "it" }, reason: "new", total: 1 }] },
  ErrorGroup: group,
  ErrorGroupList: { items: [group] },
  ErrorGroupDetail: { group, recent: [{ ...report, id: ID,
    receivedAt: AT }] },
  AlertRule: rules[0],
  AlertRulesPut: { expectedVersion: 0, rules },
  AlertRuleSet: { version: 1, signedBy: IT_USER, signedAt: AT, rules },
  UptimeStatus: { status: "up", lastCheck: LATER, checks: 3,
    upChecks: 2, upPercent: "66.6", incidents: [{ from: AT,
      to: LATER, checks: 1 }], history: [
      { at: LATER, target: "readyz", ok: true },
      { at: AT, target: "readyz", ok: false }] },
  HealthProbe: { status: "ok", build: "a1b2c3d" },
};
