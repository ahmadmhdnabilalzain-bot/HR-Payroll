import type {
  ExitSignatureInput,
  ExitSignatureView,
} from "@payroll/contract";
import { auditFor } from "../audit/hr-audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { loadEmployee } from "../people/employees";
import { loadExit, type ExitRow } from "./exit-rows";
import { visibleExit } from "./exits";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

const co = (ctx: ReqCtx) => ctx.tenant!.companyId;
const payroll = (ctx: ReqCtx) =>
  ctx.tenant!.role === "owner" || ctx.tenant!.role === "hr";

/**
 * The cancellation step of the exit checklist, found by its title (a
 * company may edit its template, so a renamed step is not locked: the
 * rule follows the step "Cancel labour card and residence visa").
 */
export const CANCELLATION_TITLE = /cancel.*visa|visa.*cancel/i;

interface SigRow { outcome: "signed" | "refused"; method: "paper" | "typed";
  settlement_version: number; recorded_by: string; recorded_at: string }

async function liveSignature(tx: Db, companyId: string, exitId: string):
  Promise<SigRow | null> {
  const [r] = await tx.query<SigRow>(
    `SELECT outcome, method, settlement_version, recorded_by, recorded_at
     FROM exit_settlement_signatures WHERE company_id = $1
       AND exit_id = $2 AND withdrawn_at IS NULL`, [companyId, exitId]);
  return r ?? null;
}

/** True when a live "signed" record covers the stored settlement. */
export async function isSignedCurrent(tx: Db, companyId: string,
  x: Pick<ExitRow, "id" | "settlementVersion">): Promise<boolean> {
  const s = await liveSignature(tx, companyId, x.id);
  return s !== null && s.outcome === "signed" &&
    s.settlement_version === x.settlementVersion &&
    x.settlementVersion >= 1;
}

async function viewOf(ctx: ReqCtx, x: ExitRow): Promise<ExitSignatureView> {
  const s = await liveSignature(ctx.tx, co(ctx), x.id);
  const current = s !== null && s.outcome === "signed" &&
    s.settlement_version === x.settlementVersion;
  return { exitId: x.id, signature: s === null ? null : {
    outcome: s.outcome, method: s.method,
    settlementVersion: s.settlement_version, recordedBy: s.recorded_by,
    recordedAt: new Date(s.recorded_at).toISOString() },
  outOfDate: s !== null && s.settlement_version !== x.settlementVersion,
  cancellationLocked: !current };
}

export async function getSignature(ctx: IdCtx): Promise<ExitSignatureView> {
  return viewOf(ctx, await visibleExit(ctx));
}

/**
 * Who may record what: owner or hr record paper entries and refusals;
 * the leaver alone types their own signature, with the name on their
 * record. Nobody else (a manager) records anything.
 */
async function assertMayRecord(ctx: IdCtx<ExitSignatureInput>, x: ExitRow) {
  const b = ctx.body;
  if (b.method === "paper") {
    if (!payroll(ctx)) throw new ApiError("SIGNATURE_NOT_ALLOWED");
    return;
  }
  if (b.outcome !== "signed" ||
    ctx.tenant!.employeeId !== x.employeeId) {
    throw new ApiError("SIGNATURE_NOT_ALLOWED");
  }
  const e = await loadEmployee(ctx.tx, ctx.deps, co(ctx), x.employeeId);
  const same = (b.typedName ?? "").trim().toLowerCase() ===
    e.fullName.trim().toLowerCase();
  if (!same) {
    throw new ApiError("VALIDATION_FAILED",
      "The typed name must match the name on the record",
      { fields: ["body.typedName"] });
  }
}

/** Records the signature (or refusal) on the stored settlement. */
export async function recordSignature(ctx: IdCtx<ExitSignatureInput>)
  : Promise<ExitSignatureView> {
  const x = await visibleExit(ctx, true);
  if (x.status !== "in-notice") throw new ApiError("EXIT_NOT_APPROVED");
  if (x.settlement === null) throw new ApiError("SETTLEMENT_REQUIRED");
  await assertMayRecord(ctx, x);
  const live = await liveSignature(ctx.tx, co(ctx), x.id);
  if (live !== null && live.settlement_version === x.settlementVersion) {
    throw new ApiError("VALIDATION_FAILED",
      "A record is already live: undo it first",
      { fields: ["signature"] });
  }
  // A record on an older settlement is out of date: it is set aside.
  if (live !== null) await withdraw(ctx, x);
  const b = ctx.body;
  await ctx.tx.query(
    `INSERT INTO exit_settlement_signatures (id, company_id, exit_id,
       outcome, method, settlement_version, recorded_by, recorded_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [ctx.deps.newId(), co(ctx), x.id, b.outcome, b.method,
      x.settlementVersion, ctx.user!.id, ctx.deps.now().toISOString()]);
  await auditFor(ctx, "exit", "exit.settlement-signature", x.id,
    { sigOutcome: b.outcome, sigMethod: b.method,
      version: x.settlementVersion });
  return viewOf(ctx, x);
}

async function withdraw(ctx: ReqCtx, x: ExitRow): Promise<void> {
  await ctx.tx.query(
    `UPDATE exit_settlement_signatures SET withdrawn_at = $3,
       withdrawn_by = $4 WHERE company_id = $1 AND exit_id = $2
       AND withdrawn_at IS NULL`,
    [co(ctx), x.id, ctx.deps.now().toISOString(), ctx.user!.id]);
}

export async function undoSignature(ctx: IdCtx): Promise<ExitSignatureView> {
  const x = await visibleExit(ctx, true);
  if (x.status !== "in-notice") throw new ApiError("EXIT_NOT_APPROVED");
  const live = await liveSignature(ctx.tx, co(ctx), x.id);
  if (live === null) throw new ApiError("NOT_FOUND");
  await withdraw(ctx, x);
  await auditFor(ctx, "exit", "exit.settlement-signature-undone", x.id,
    { sigOutcome: live.outcome, version: live.settlement_version });
  return viewOf(ctx, x);
}

/**
 * The server's lock (LEDGER 24cd item 7): the cancellation step, and
 * the close after it, wait until a live "signed" record covers the
 * stored settlement. 409 SETTLEMENT_NOT_SIGNED. The refusal itself is
 * not stored (the request rolls back); the record, the undo and the
 * step that finally goes through are each in the audit trail.
 */
export async function assertCancellationUnlocked(ctx: ReqCtx,
  x: ExitRow): Promise<void> {
  if (await isSignedCurrent(ctx.tx, co(ctx), x)) return;
  throw new ApiError("SETTLEMENT_NOT_SIGNED");
}

/** The exit's cancellation step is being finished: the lock applies. */
export async function guardCancellationTask(ctx: ReqCtx, r: {
  flow_type: string | null; flow_id: string | null; source: string;
  title: string }): Promise<void> {
  if (r.flow_type !== "exit" || r.flow_id === null ||
    r.source !== "exit-template" || !CANCELLATION_TITLE.test(r.title)) {
    return;
  }
  const x = await loadExit(ctx.tx, ctx.deps, co(ctx), r.flow_id, false);
  await assertCancellationUnlocked(ctx, x);
}

/** Closing needs the signature while a cancellation step stands. */
export async function guardClose(ctx: ReqCtx, x: ExitRow): Promise<void> {
  const rows = await ctx.tx.query<{ title: string }>(
    `SELECT title FROM tasks WHERE company_id = $1 AND flow_type = 'exit'
       AND flow_id = $2 AND source = 'exit-template'
       AND status <> 'cancelled'`, [co(ctx), x.id]);
  if (rows.some((r) => CANCELLATION_TITLE.test(r.title))) {
    await assertCancellationUnlocked(ctx, x);
  }
}
