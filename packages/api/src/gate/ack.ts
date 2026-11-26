import {
  GATE_STATEMENT,
  type GateAcknowledge,
  type GateReport,
} from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { loadRun } from "../payroll/pay-runs";
import { sealerFor } from "../people/employees";
import { evaluateGate, gateStatus } from "./checks";
import { loadGateInput } from "./load";

/** The gate as it stands now (recomputed on every read). */
export async function computeGate(tx: Db, deps: HandlerDeps,
  companyId: string, runId: string): Promise<GateReport> {
  const out = evaluateGate(await loadGateInput(tx, deps, companyId, runId));
  return { runId, status: gateStatus(out.findings),
    findings: out.findings, checksNotRun: out.checksNotRun,
    computedAt: deps.now().toISOString(), statement: GATE_STATEMENT };
}

export async function gateReport(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<GateReport> {
  const c = ctx.tenant!.companyId;
  await loadRun(ctx.tx, c, ctx.params.id);
  return computeGate(ctx.tx, ctx.deps, c, ctx.params.id);
}

/**
 * Marks one open review finding as reviewed, with a sealed note. Draft
 * runs only; errors and info items cannot be acknowledged; the same
 * fingerprint twice is a no-op.
 */
export async function acknowledge(ctx: ReqCtx<GateAcknowledge, unknown,
  { id: string }>): Promise<GateReport> {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id, true);
  if (run.status !== "draft") throw new ApiError("RUN_NOT_DRAFT");
  const before = await computeGate(tx, deps, c, run.id);
  const f = before.findings.find((x) => x.fingerprint === body.fingerprint);
  if (f === undefined) throw new ApiError("FINDING_NOT_FOUND");
  if (f.severity !== "review") {
    throw new ApiError("FINDING_NOT_ACKNOWLEDGEABLE");
  }
  if (f.acknowledged !== null) return before;
  const s = await sealerFor(tx, deps, c, "gate_acknowledgements");
  const at = deps.now().toISOString();
  await tx.query(`INSERT INTO gate_acknowledgements (company_id, run_id,
      fingerprint, acknowledged_by, acknowledged_at, note_enc)
    VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
  [c, run.id, f.fingerprint, ctx.user!.id, at,
    s.seal("note_enc", `${run.id}:${f.fingerprint}`, body.note)]);
  await ownerAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "gate.acknowledged", entityType: "pay-run", entityId: run.id,
    data: { runId: run.id, code: f.code } });
  return computeGate(tx, deps, c, run.id);
}

/**
 * Inside the approve transaction: the gate must be clear, else 409
 * GATE_NOT_CLEAR listing the open codes (codes only, no values).
 */
export async function assertGateClear(tx: Db, deps: HandlerDeps,
  companyId: string, runId: string): Promise<void> {
  const g = await computeGate(tx, deps, companyId, runId);
  if (g.status === "clear") return;
  const open = g.findings.filter((f) => f.severity === "error" ||
    (f.severity === "review" && f.acknowledged === null));
  throw new ApiError("GATE_NOT_CLEAR", undefined,
    { codes: [...new Set(open.map((f) => f.code))] });
}
