import {
  REPLAY_STATEMENT,
  type ReplayChange,
  type ReplayRequest,
  type ReplayResult,
} from "@payroll/contract";
import {
  GRATUITY_PACKS,
  PAYROLL_PACKS,
  selectPack,
  sub,
  type Fils,
  type RulePack,
} from "@payroll/engine";
import { ownerAudit } from "../audit/owner-audit";
import { parseAed, toMoney, toSignedMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { periodBounds } from "../leave/days";
import { loadRun } from "../payroll/pay-runs";
import { payslipsOfRun } from "../payroll/payslips";
import { openSnapshot } from "../payroll/snapshot";
import { replayRun, type Pair, type ReplayComputedRow } from "./compute";

const PACKS: Record<string, readonly RulePack[]> = {
  "ae-payroll": PAYROLL_PACKS, "ae-gratuity": GRATUITY_PACKS };

/** The key must exist in the pack and keep its value's type (422). */
function paramOf(change: Extract<ReplayChange, { kind: "rule" }>,
  onDate: string): ReplayResult["param"] {
  const pack = selectPack(PACKS[change.packId]!, onDate);
  const p = Object.hasOwn(pack.params, change.key)
    ? pack.params[change.key]! : undefined;
  if (p === undefined) {
    throw new ApiError("REPLAY_CHANGE_INVALID", undefined,
      { reason: "unknown-key" });
  }
  if (typeof p.value !== typeof change.newValue) {
    throw new ApiError("REPLAY_CHANGE_INVALID", undefined,
      { reason: "type-mismatch" });
  }
  return { from: { value: p.value, status: p.status },
    to: { value: change.newValue, status: "hypothetical" } };
}

const pair = (p: Pair | null) => p === null ? null
  : { gross: toMoney(p.gross), net: toMoney(p.net) };
const diff = (a: Fils, b: Fils) => toSignedMoney(sub(a, b));

function rowOut(r: ReplayComputedRow): ReplayResult["rows"][number] {
  const s = r.settlement;
  return { employeeId: r.employeeId, employeeName: r.employeeName,
    status: r.status, code: r.code, engineCode: r.engineCode,
    paidGross: toMoney(r.paidGross), before: pair(r.before),
    after: pair(r.after),
    delta: r.before === null || r.after === null ? null
      : { gross: diff(r.after.gross, r.before.gross),
        net: diff(r.after.net, r.before.net) },
    baselineMatchesPaid: r.baselineMatchesPaid,
    changedLines: r.changedLines.map((l) => ({ traceId: l.traceId,
      before: toMoney(l.before), after: toMoney(l.after) })),
    settlement: { status: s.status,
      before: s.before === null ? null : toMoney(s.before),
      after: s.after === null ? null : toMoney(s.after),
      delta: s.before === null || s.after === null ? null
        : diff(s.after, s.before) } };
}

function checkEmployees(change: ReplayChange, inRun: Set<string>): void {
  if (change.kind !== "raise" || change.employeeIds === undefined) return;
  const out = change.employeeIds.filter((id) => !inRun.has(id));
  if (out.length > 0) {
    throw new ApiError("EMPLOYEE_NOT_IN_RUN", undefined,
      { employeeIds: out });
  }
}

/** POST /v1/pay-runs/{id}/replay: computed, never stored (HYPOTHETICAL). */
export async function replayPayRun(ctx: ReqCtx<ReplayRequest, unknown,
  { id: string }>): Promise<ReplayResult> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const change = ctx.body.change;
  const run = await loadRun(tx, c, ctx.params.id);
  if (run.status === "void") throw new ApiError("RUN_VOID");
  const s = await openSnapshot(tx, deps, c, run.id, run.snapshot_enc);
  const param = change.kind === "rule"
    ? paramOf(change, periodBounds(s.period).last) : null;
  checkEmployees(change, new Set(s.employees.map((e) => e.employeeId)));
  const paid = (await payslipsOfRun(tx, deps, c, run.id)).map((p) =>
    ({ employeeId: p.employeeId, gross: parseAed(p.gross) }));
  const out = replayRun(s, paid, change);
  await ownerAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "replay.run", entityType: "pay-run",
    entityId: run.id, data: { runId: run.id, kind: change.kind,
      ...(change.kind === "rule"
        ? { rulePack: change.packId, paramKey: change.key } : {}),
      replayedCount: out.totals.replayedCount } });
  const t = out.totals;
  return { hypothetical: true, label: "HYPOTHETICAL",
    statement: REPLAY_STATEMENT, runId: run.id, period: s.period, change,
    param, rows: out.rows.map(rowOut), totals: { before: toMoney(t.before),
      after: toMoney(t.after), delta: diff(t.after, t.before),
      replayedCount: t.replayedCount,
      notReplayedCount: t.notReplayedCount } };
}
