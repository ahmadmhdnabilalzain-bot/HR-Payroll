import {
  MONEY_MAX_FILS,
  NOT_COMPUTED_PAY,
  REIMBURSEMENT_WPS_NOTE,
  type ChainStep,
  type PayRunProblem,
  type RunAttention,
  type PayRun,
  type PayRunCreate,
} from "@payroll/contract";
import { fils, type WpsRoute } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { emitEvent } from "../channels/events";
import { eventCtx } from "../channels/notify";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import {
  linkClaims,
  markReimbursed,
  pendingClaimCount,
  releaseClaims,
} from "../expenses/run-claims";
import { queuePayRunPosting } from "../ledger/payroll-events";
import { sealerFor } from "../people/employees";
import { dubaiDate } from "../time/dubai";
import { reimbursementNoteFor, wpsRouteOf } from "../tenant/wps-route";
import { payeesWithInvalidIban, uaeOnlyOf } from "./payee-account";
import { startChain, withApprovalChain } from "./chain-store";
import { diffSnapshots, lastApproved, type Change } from "./changes";
import { attentionOf, undecidedDays } from "./attention";
import { computePayRun, type RunSnapshot } from "./compute";
import { driftOf, runNotComputed, runTotals, takesOf } from "./run-totals";
import { problemsError } from "./problems";
import { payslipsOfRun, storePayslips } from "./payslips";
import {
  buildSnapshot,
  openSnapshot,
  sealSnapshot,
  snapshotHash,
} from "./snapshot";

export interface RunRow {
  company_id: string;
  id: string;
  year: number;
  month: number;
  status: PayRun["status"];
  idempotency_key: string;
  request_hash: string;
  input_hash: string;
  snapshot_enc: string;
  gross: bigint;
  employee_count: number;
  created_by: string;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
  sif_file_id: string | null;
  reimbursement_total: bigint;
  claim_count: number;
  pending_claim_count: number;
  changes: Change[];
  invalid_iban_count: number;
  net: bigint | null;
  held_count: number | null;
  held_net: bigint | null;
  time_inputs: "none-recorded" | "timesheets" | null;
  not_computed: string[] | null;
  chain: ChainStep[] | null;
  chain_version: number | null;
  uncomputed: PayRunProblem[];
  attention: RunAttention[];
}

/**
 * The run with its current file id (the one nothing replaces: a
 * run can have a chain of files, LEDGER 24ac), derived by a subquery so
 * an approved run row is never updated for it.
 */
export const RUN_SELECT = `SELECT r.*, (SELECT s.id FROM sif_files s
    WHERE s.company_id = r.company_id AND s.pay_run_id = r.id
    AND NOT EXISTS (SELECT 1 FROM sif_files n
      WHERE n.company_id = s.company_id AND n.supersedes = s.id))
    AS sif_file_id
  FROM pay_runs r`;

export const toPayRun = (r: RunRow, route: WpsRoute,
  approvalChain?: PayRun["approvalChain"]): PayRun => ({
  id: r.id, period: { year: r.year, month: r.month }, status: r.status,
  createdBy: r.created_by, approvedBy: r.approved_by,
  createdAt: r.created_at, approvedAt: r.approved_at,
  inputHash: r.input_hash, employeeCount: r.employee_count,
  gross: toMoney(fils(BigInt(r.gross))),
  // A run made before computation says what it never computed.
  notComputed: r.net === null ? [...NOT_COMPUTED_PAY]
    : [...(r.not_computed ?? [])],
  ...(r.net === null ? {} : { net: toMoney(fils(BigInt(r.net))),
    heldPayees: r.held_count ?? 0,
    heldNet: toMoney(fils(BigInt(r.held_net ?? 0n))),
    ...(r.time_inputs === null ? {} : { timeInputs: r.time_inputs }) }),
  attention: r.attention, uncomputed: r.uncomputed,
  sifFileId: r.sif_file_id, changedSinceLastRun: r.changes,
  reimbursementTotal: toMoney(fils(BigInt(r.reimbursement_total))),
  claimCount: r.claim_count, pendingClaimCount: r.pending_claim_count,
  payeesWithInvalidIban: r.invalid_iban_count,
  reimbursementNote: reimbursementNoteFor(route,
    r.claim_count > 0 ? REIMBURSEMENT_WPS_NOTE : null),
  ...(approvalChain === undefined ? {} : { approvalChain }) });

/** The wire run with the tenant's salary-file route applied. */
export async function toPayRunIn(tx: Db, r: RunRow): Promise<PayRun> {
  const route = await wpsRouteOf(tx, r.company_id);
  return withApprovalChain(tx, [r], (x, c) => toPayRun(x, route, c))
    .then((l) => l[0]!);
}

export async function loadRun(tx: Db, companyId: string, id: string,
  lock = false): Promise<RunRow> {
  const [r] = await tx.query<RunRow>(`${RUN_SELECT}
    WHERE r.company_id = $1 AND r.id = $2 ${lock ? "FOR UPDATE OF r" : ""}`,
  [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

async function byKey(tx: Db, companyId: string, key: string) {
  const [r] = await tx.query<RunRow>(`${RUN_SELECT}
    WHERE r.company_id = $1 AND r.idempotency_key = $2`, [companyId, key]);
  return r ?? null;
}

/** Same key and body: the stored run (200), even if it was voided. */
async function replay(tx: Db, r: RunRow, requestHash: string):
  Promise<Reply> {
  if (r.request_hash !== requestHash) {
    throw new ApiError("IDEMPOTENCY_KEY_REUSED");
  }
  return new Reply(200, await toPayRunIn(tx, r));
}

async function liveRunExists(tx: Db, companyId: string, b: PayRunCreate) {
  const r = await tx.query(
    `SELECT 1 FROM pay_runs WHERE company_id = $1 AND year = $2
     AND month = $3 AND status <> 'void'`,
    [companyId, b.period.year, b.period.month]);
  return r.length > 0;
}


/** No conflict target: the key and the one-live-run index both count. */
const INSERT_RUN = `INSERT INTO pay_runs (id, company_id, year, month,
    status, idempotency_key, request_hash, input_hash, snapshot_enc, gross,
    employee_count, created_by, created_at, changes, reimbursement_total,
    claim_count, pending_claim_count, invalid_iban_count, net, held_count,
    held_net, time_inputs, not_computed, uncomputed, attention)
  VALUES ($1, $2, $3, $4, 'draft', $5, $6, $7, $8, $9, $10, $11, $12, $13,
    $14, $15, $16, $17, $18, $19, $20, $21, $22, $23::jsonb, $24::jsonb)
  ON CONFLICT DO NOTHING RETURNING id`;

type Computed = ReturnType<typeof computePayRun>;

/** The insert; null when another request won the key or the month. */
async function insertRun(ctx: ReqCtx<PayRunCreate>, key: string,
  requestHash: string, snap: RunSnapshot, out: Computed) {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  const id = deps.newId();
  const at = deps.now().toISOString();
  const mac = (await sealerFor(tx, deps, c)).mac;
  const inputHash = snapshotHash(snap, mac);
  const changes = diffSnapshots(await lastApproved(tx, deps, c), snap);
  // Only people who are in the run: a person left out for an amount the
  // wire cannot carry is not part of the total shown.
  const inRun = new Set(out.payslips.map((p) => p.employeeId));
  const reimbursed = snap.reimbursements.filter((r) =>
    inRun.has(r.employeeId)).reduce((n, r) => n + r.amount, 0n);
  const totals = runTotals(out.payslips);
  const pending = await pendingClaimCount(tx, c,
    snap.employees.map((e) => e.employeeId));
  const inserted = await tx.query(INSERT_RUN,
    [id, c, body.period.year, body.period.month, key, requestHash,
      inputHash, await sealSnapshot(tx, deps, c, id, snap),
      out.gross.toString(), out.payslips.length, ctx.user!.id, at,
      JSON.stringify(changes), reimbursed.toString(),
      snap.reimbursements.length, pending, payeesWithInvalidIban(
        snap.employees, uaeOnlyOf(snap.policy)), totals.net.toString(),
      totals.heldCount, totals.heldNet.toString(),
      snap.timeInputs ?? "none-recorded", runNotComputed(out.payslips),
      JSON.stringify(out.uncomputed), JSON.stringify(attentionOf({
        payslips: out.payslips, uncomputed: out.uncomputed,
        snapshot: snap }))]);
  return inserted.length === 0 ? null : { id, at, inputHash };
}

/**
 * A month after the current Dubai month cannot be paid yet, and a month
 * before the latest signed-off one needs the explicit flag (deduction
 * balances were taken in month order). LEDGER 24bo.
 */
async function checkPeriod(ctx: ReqCtx<PayRunCreate>): Promise<void> {
  const { tx, deps, body } = ctx;
  const key = (p: { year: number; month: number }) =>
    p.year * 12 + p.month;
  const today = dubaiDate(deps.now());
  const now = { year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)) };
  if (key(body.period) > key(now)) throw new ApiError("RUN_PERIOD_FUTURE");
  const [r] = await tx.query<{ year: number; month: number }>(
    `SELECT year, month FROM pay_runs WHERE company_id = $1
     AND status = 'approved' ORDER BY year DESC, month DESC LIMIT 1`,
    [ctx.tenant!.companyId]);
  if (r !== undefined && key(body.period) < key(r) &&
    body.allowEarlierPeriod !== true) {
    throw new ApiError("RUN_PERIOD_OUT_OF_ORDER");
  }
}

/**
 * HR hears of people held out of the file for want of an account, when
 * the run is made and again when it is signed off (24bj 2). A count
 * only; the notice carries no name and no account.
 */
async function notifyHeld(ctx: ReqCtx<any, any, any>, payRunId: string,
  period: PayRun["period"], heldPayees: number): Promise<void> {
  if (heldPayees === 0) return;
  await emitEvent(eventCtx(ctx), { type: "pay-run.attention", payRunId,
    period, heldPayees });
}

/**
 * The stored run for this key (a 200 replay), or 409 when another run
 * holds the month. The key is read again after the month check: a
 * request with the same key may have committed between the two reads.
 */
async function priorRun(tx: Db, c: string, key: string, body: PayRunCreate,
  requestHash: string): Promise<Reply | null> {
  const prior = await byKey(tx, c, key);
  if (prior !== null) return replay(tx, prior, requestHash);
  if (!(await liveRunExists(tx, c, body))) return null;
  const won = await byKey(tx, c, key);
  if (won !== null) return replay(tx, won, requestHash);
  throw new ApiError("RUN_EXISTS_FOR_PERIOD");
}

/**
 * Idempotent create. The key is looked up first (a retry after inputs
 * changed still gets its run); the insert uses ON CONFLICT DO NOTHING
 * on the key and on the one-live-run-per-month index, and a loser
 * re-reads by key. No SQL error is caught inside the transaction.
 * Approved expense claims are linked only after the insert succeeds,
 * so a replay or a conflict never links a claim.
 */
export async function createPayRun(ctx: ReqCtx<PayRunCreate>, key: string)
  : Promise<Reply> {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  const requestHash = sha256Hex(canonicalJson(body));
  const prior = await priorRun(tx, c, key, body, requestHash);
  if (prior !== null) return prior;
  await checkPeriod(ctx);
  const snap = await buildSnapshot(tx, deps, c, body, { newRun: true });
  const out = computePayRun(snap);
  if (out.problems.length > 0) throw problemsError(out.problems);
  // Nobody could be computed: the reasons are the answer, no run.
  if (out.payslips.length === 0 && out.uncomputed.length > 0) {
    throw problemsError(out.uncomputed);
  }
  if (out.payslips.length === 0) throw new ApiError("RUN_EMPTY");
  const inRun = new Set(out.payslips.map((p) => p.employeeId));
  const claimsTotal = snap.reimbursements.filter((r) =>
    inRun.has(r.employeeId)).reduce((n, r) => n + r.amount, 0n);
  if (claimsTotal > MONEY_MAX_FILS) {
    throw problemsError([{ employeeId: out.payslips[0]!.employeeId,
      code: "VALIDATION_FAILED", missing: ["runReimbursement"] }]);
  }
  const run = await insertRun(ctx, key, requestHash, snap, out);
  if (run === null) {
    const winner = await byKey(tx, c, key);
    if (winner !== null) return replay(tx, winner, requestHash);
    throw new ApiError("RUN_EXISTS_FOR_PERIOD");
  }
  await storePayslips(tx, deps, c, run.id, out.payslips);
  const chainVersion = await startChain(tx, c, run.id, ctx.user!.id, run.at);
  await linkClaims(ctx, run.id, snap.reimbursements);
  await appendAudit(tx, { companyId: c, at: run.at,
    actorUserId: ctx.user!.id, action: "pay-run.created",
    entityType: "pay-run", entityId: run.id, data: { ...body.period,
      employeeCount: out.payslips.length, inputHash: run.inputHash,
      heldPayees: out.payslips.filter((p) => p.held !== null).length,
      timeInputs: snap.timeInputs ?? "none-recorded",
      uncomputed: out.uncomputed.length,
      undecidedDays: undecidedDays(snap),
      ...(body.allowEarlierPeriod === true ? { earlierPeriod: true } : {}),
      ...(chainVersion === null ? {} : { chainVersion }) } });
  await notifyHeld(ctx, run.id, body.period,
    out.payslips.filter((x) => x.held !== null).length);
  return new Reply(201, await toPayRunIn(tx, await loadRun(tx, c, run.id)));
}

/**
 * Owner with an MFA session, not the creator, draft only; and the
 * inputs (salaries, unpaid leave) must still hash to the run's
 * inputHash, so a stale draft is never approved. A run with a
 * configured chain signs off through `signOffPayRun` instead.
 */
export async function approvePayRun(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<PayRun> {
  const c = ctx.tenant!.companyId;
  const r = await loadRun(ctx.tx, c, ctx.params.id, true);
  if (r.status !== "draft") throw new ApiError("RUN_NOT_DRAFT");
  if (r.chain !== null) throw new ApiError("CHAIN_SIGN_OFF_REQUIRED");
  if (r.created_by === ctx.user!.id) throw new ApiError("SOD_VIOLATION");
  return finalisePayRun(ctx, r);
}

/**
 * The one place a run becomes approved: the last signature of its
 * chain, or the single approval of a run without one. Checks the
 * inputs and the pay again, then freezes the run, takes the
 * deductions, queues the finance posting and emits the event, all in
 * the caller's transaction.
 */
export async function finalisePayRun(ctx: ReqCtx<any, any, any>, r: RunRow)
  : Promise<PayRun> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const stored = await openSnapshot(tx, deps, c, r.id, r.snapshot_enc);
  // Named items first: they are the reason to void and make it again.
  const again = computePayRun(stored);
  refuseOpenItems(stored, again);
  const entities = await activeEntityCount(tx, c);
  if (entities > 1) throw new ApiError("LEDGER_ENTITY_REQUIRED");
  const now = await buildSnapshot(tx, deps, c,
    { period: stored.period, entries: stored.entries },
    { runId: r.id, asOf: stored.inputsAsOf ?? null });
  const mac = (await sealerFor(tx, deps, c)).mac;
  if (snapshotHash(now, mac) !== r.input_hash) {
    throw new ApiError("RUN_INPUTS_CHANGED");
  }
  // Counted again from the stored snapshot, whatever the column says: a
  // run with an account that would stop its file is not signed off, so
  // it is never approved into a state with no way to a file (LEDGER 24ac).
  const invalid = payeesWithInvalidIban(stored.employees,
    uaeOnlyOf(stored.policy));
  if (invalid > 0) {
    throw new ApiError("PAYEE_IBAN_INVALID", `${invalid} payee(s) have a ` +
      "payment account that fails the check. Correct them, then void this " +
      "draft and make the run again.", { count: String(invalid) });
  }
  // The same inputs must still give the same pay: recompute from the
  // stored snapshot and compare with the stored payslips, so a draft is
  // never approved on figures the code would no longer produce.
  const drift = driftOf(await payslipsOfRun(tx, deps, c, r.id),
    again.payslips);
  if (again.problems.length > 0 || drift.length > 0) {
    throw new ApiError("RUN_INPUTS_CHANGED", "the pay no longer " +
      "reproduces from this draft's inputs; void it and make it again",
      { count: String(drift.length) });
  }
  const at = deps.now().toISOString();
  await tx.query(
    `UPDATE pay_runs SET status = 'approved', approved_by = $3,
       approved_at = $4, attention = $5::jsonb
     WHERE company_id = $1 AND id = $2`,
    [c, r.id, ctx.user!.id, at, JSON.stringify([...r.attention,
      ...(entities === 1 ? [] : [{ code: "NOT_POSTED", level: "review",
        count: again.payslips.length }])])]);
  if (r.chain === null) {
    await auditOneOffsSeen(tx, c, ctx.user!.id, r, at);
  }
  const takes = takesOf(stored, again.payslips);
  for (const t of takes) {
    await tx.query(`INSERT INTO pay_deduction_takes (company_id,
      deduction_id, pay_run_id, taken_fils) VALUES ($1, $2, $3, $4)`,
    [c, t.deductionId, r.id, t.taken.toString()]);
  }
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-run.approved", entityType: "pay-run", entityId: r.id,
    data: { year: r.year, month: r.month,
      heldPayees: again.payslips.filter((p) => p.held !== null).length,
      deductionsTaken: takes.length, posted: entities === 1,
      oneOffs: again.payslips.flatMap((x) => x.lines).filter((l) =>
        l.kind === "one-off").length,
      ...(r.chain === null ? {} : { chainSteps: r.chain.length }) } });
  await markReimbursed(ctx, r.id, r.claim_count);
  // The outbox row is written in this transaction, so it exists exactly
  // when the approval does (finance slice A1b, spec 3.6).
  await queuePayRunPosting(tx, deps, c, { id: r.id, year: r.year,
    month: r.month, createdBy: r.created_by, approvedBy: ctx.user!.id }, at);
  await notifyHeld(ctx, r.id, { year: r.year, month: r.month },
    again.payslips.filter((x) => x.held !== null).length);
  await emitEvent(eventCtx(ctx), { type: "pay-run.signed-off",
    payRunId: r.id, period: { year: r.year, month: r.month } });
  return toPayRunIn(tx, await loadRun(tx, c, r.id));
}

/** Live ledger entities: pay posts to the one active entity only. */
async function activeEntityCount(tx: Db, companyId: string)
  : Promise<number> {
  const [r] = await tx.query<{ n: string }>(
    "SELECT count(*)::text AS n FROM ledger_entities WHERE company_id " +
    "= $1 AND active", [companyId]);
  return Number(r?.n ?? 0);
}

/**
 * A run with a person who cannot be computed, or an absence day nobody
 * has decided, is not signed off (LEDGER 24bo): void it and make it
 * again once the inputs are in.
 */
function refuseOpenItems(stored: RunSnapshot,
  again: ReturnType<typeof computePayRun>): void {
  const people = new Set(again.uncomputed.map((p) => p.employeeId)).size;
  if (people > 0) {
    throw new ApiError("RUN_PEOPLE_NOT_COMPUTED", undefined,
      { count: String(people) });
  }
  const days = undecidedDays(stored);
  if (days > 0) {
    throw new ApiError("RUN_ABSENCE_UNDECIDED", undefined,
      { count: String(days) });
  }
}

/**
 * The second person sees the typed one-offs listed on the run's attention
 * list; an audit line records that they were shown (LEDGER 24bo, F9).
 */
export async function auditOneOffsSeen(tx: Db, companyId: string,
  userId: string, r: Pick<RunRow, "id" | "attention">, at: string)
  : Promise<void> {
  const typed = r.attention.find((x) => x.code === "ONE_OFFS_TYPED");
  if (typed === undefined) return;
  await appendAudit(tx, { companyId, at, actorUserId: userId,
    action: "pay-run.one-offs.listed", entityType: "pay-run",
    entityId: r.id, data: { oneOffs: typed.count } });
}

/**
 * The same refusal from what the run stored when it was made: every
 * signer of the chain meets it, not only the last one.
 */
export function refuseStoredStops(a: readonly RunAttention[]): void {
  const n = (code: RunAttention["code"]) =>
    a.find((x) => x.code === code)?.count ?? 0;
  if (n("PEOPLE_NOT_COMPUTED") > 0) {
    throw new ApiError("RUN_PEOPLE_NOT_COMPUTED", undefined,
      { count: String(n("PEOPLE_NOT_COMPUTED")) });
  }
  if (n("ABSENCE_UNDECIDED") > 0) {
    throw new ApiError("RUN_ABSENCE_UNDECIDED", undefined,
      { count: String(n("ABSENCE_UNDECIDED")) });
  }
}

export async function voidPayRun(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<PayRun> {
  const c = ctx.tenant!.companyId;
  const r = await loadRun(ctx.tx, c, ctx.params.id, true);
  if (r.status !== "draft") throw new ApiError("RUN_NOT_DRAFT");
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query("UPDATE pay_runs SET status = 'void', voided_at = $3 " +
    "WHERE company_id = $1 AND id = $2", [c, r.id, at]);
  await appendAudit(ctx.tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-run.voided", entityType: "pay-run", entityId: r.id,
    data: { year: r.year, month: r.month } });
  await releaseClaims(ctx, r.id);
  return toPayRunIn(ctx.tx, await loadRun(ctx.tx, c, r.id));
}
