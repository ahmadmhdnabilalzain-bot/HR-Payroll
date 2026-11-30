/**
 * Error monitoring handlers (LEDGER 24al, 24cy). A report arrives
 * already scrubbed; it is checked again (a field that scrubbing would
 * still change is refused with MONITOR_REPORT_HAS_DATA, its field
 * names only in the answer, nothing stored), stored, and the company's
 * alert rules are evaluated against the reports before it. Reading is
 * for the IT seat (the route table says so); nothing here holds pay.
 */
import type { AlertRule, AlertRulesPut, ErrorReportCreate }
  from "@payroll/contract";
import {
  evaluateAlerts,
  fingerprintOf,
  groupReports,
  reportProblems,
  rulesProblem,
  uptimeSummary,
} from "@payroll/monitor";
import { auditFor, hrAudit } from "../audit/hr-audit";
import type { Gate, ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { rateLimit, type Limit } from "../http/rate-limit";
import { sqlMonitorStore, type MonitorStore } from "./store";

/** Before the IT seat signs a rule set: tell IT of every new error. */
export const DEFAULT_RULES: readonly AlertRule[] = [
  { id: "new-error", name: "A new error", kind: "new",
    notify: { kind: "seat", id: "it" }, enabled: true },
];

const RECENT = 50;

/** Per minute; product defaults. A report is cheap, a flood is not. */
const REPORT_LIMIT: Limit = { name: "monitor-report", perUser: 30,
  perCompany: 300 };

/** The route gate of `reportError` (see routes/monitor.ts). */
export const limitReports: Gate = (tx, deps, who) =>
  rateLimit(tx, deps, who.companyId, who.userId, REPORT_LIMIT);

function storeOf(ctx: ReqCtx): MonitorStore {
  return (ctx.deps.monitorStores ?? sqlMonitorStore)(ctx.tx,
    ctx.tenant!.companyId);
}

export async function reportError(ctx: ReqCtx<ErrorReportCreate>) {
  const now = ctx.deps.now().toISOString();
  // What the client says about itself is not trusted: the group key is
  // computed here from the message and route, the seat is the caller's
  // own role, and the time is when this server received the report.
  const sent = ctx.body;
  const r = { ...sent, fingerprint: fingerprintOf("report", sent.message,
    sent.route), seat: ctx.tenant!.role, at: now };
  const problems = reportProblems(r);
  if (problems.length > 0) {
    throw new ApiError("MONITOR_REPORT_HAS_DATA", undefined,
      { fields: problems });
  }
  const store = storeOf(ctx);
  const id = ctx.deps.newId();
  const history = await store.reports(r.fingerprint);
  const set = await store.ruleSet();
  const fired = evaluateAlerts(set?.rules ?? DEFAULT_RULES, history, r);
  await store.addReport({ ...r, id, receivedAt: now });
  await store.addAlerts(fired.map((a) => ({ ...a, id: ctx.deps.newId(),
    reportId: id, ruleVersion: set?.version ?? 0, at: now })));
  if (fired.length > 0) {
    await auditFor(ctx, "monitor_error", "monitor.alert.fired", id,
      { count: fired.length });
  }
  return { id, fingerprint: r.fingerprint, alerts: fired };
}

export async function listErrorGroups(ctx: ReqCtx) {
  return { items: groupReports(await storeOf(ctx).reports()) };
}

type FpCtx = ReqCtx<unknown, unknown, { fingerprint: string }>;

export async function getErrorGroup(ctx: FpCtx) {
  const rs = await storeOf(ctx).reports(ctx.params.fingerprint);
  const group = groupReports(rs)[0];
  if (group === undefined) throw new ApiError("NOT_FOUND");
  return { group, recent: rs.slice(-RECENT).reverse() };
}

export async function getAlertRules(ctx: ReqCtx) {
  const set = await storeOf(ctx).ruleSet();
  return set === null ? { version: 0, signedBy: null, signedAt: null,
    rules: [...DEFAULT_RULES] } : set;
}

/** A new signed version; the one read must still be the newest. */
export async function putAlertRules(ctx: ReqCtx<AlertRulesPut>) {
  const store = storeOf(ctx);
  const was = (await store.ruleSet())?.version ?? 0;
  if (ctx.body.expectedVersion !== was) {
    throw new ApiError("MONITOR_RULES_CHANGED", undefined,
      { current: String(was) });
  }
  const problem = rulesProblem(ctx.body.rules);
  if (problem !== null) {
    throw new ApiError("MONITOR_RULES_INVALID", undefined,
      { problem });
  }
  const row = { version: was + 1, rules: ctx.body.rules,
    signedBy: ctx.user!.id, signedAt: ctx.deps.now().toISOString() };
  await store.addRuleSet(row);
  // A rule set has no row id of its own: the version is the key.
  await hrAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: row.signedAt, actorUserId: ctx.user!.id,
    action: "monitor.alert-rules.signed", entityType: "monitor_rules",
    entityId: null, data: { version: row.version,
      count: row.rules.length } });
  return row;
}

export async function getUptime(ctx: ReqCtx) {
  return uptimeSummary(ctx.deps.uptime?.checks() ?? []);
}
