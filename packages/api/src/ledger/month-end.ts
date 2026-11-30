import { MONTH_END_SOURCE } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { sealBalances } from "./accrual-store";
import { place } from "./entry";
import { buildGlBatch } from "./gl-batch";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { insertReversal, loadJournal } from "./journal-reverse";
import { useException } from "./lock-exceptions";
import {
  planMonthEnd,
  payloadOfItem,
  reasonLine,
  viewOf,
  type MonthEndInput,
  type Plan,
  type PlanView,
} from "./month-end-plan";
import { writePostingEvent } from "./outbox";
import { pinnedWorker } from "./posting-worker";
import { runPosting } from "./posting-run";
import {
  assertGrant,
  assertStepUp,
  loadPrincipal,
  type Principal,
} from "./principal";

/**
 * The month end in three steps, each by a different hand (spec 3.6):
 * prepare (the dry run is kept, with a hash of everything it would
 * post), sign off (a second person, in a step-up session, on exactly
 * that hash) and book (a poster, in a step-up session, who triggers the
 * posting worker; the figures are recomputed and must still match). A
 * month end is declined, never edited. Nothing posts before the book.
 */
const ymOf = (period: string) => [Number(period.slice(0, 4)),
  Number(period.slice(5, 7))] as const;

interface RunRow {
  id: string;
  period_year: number;
  period_month: number;
  plan_hash: string;
  status: string;
  prepared_by: string;
  decided_by: string | null;
}

const RUN_COLS = `id, period_year, period_month, plan_hash, status,
  prepared_by, decided_by`;

const periodOfRow = (r: RunRow) => `${r.period_year}-${String(
  r.period_month).padStart(2, "0")}`;

async function loadRun(tx: Db, p: Principal, id: string): Promise<RunRow> {
  const [r] = await tx.query<RunRow>(
    `SELECT ${RUN_COLS} FROM month_end_runs
     WHERE company_id = $1 AND entity_id = $2 AND id = $3 FOR UPDATE`,
    [p.companyId, p.entityId, id]);
  if (r === undefined) {
    throw new CodedError("MONTH_END_NOT_FOUND", "No such month end");
  }
  return r;
}

function refuseIfBlocked(plan: Plan): void {
  if (plan.blocked.length > 0) {
    throw new CodedError("MONTH_END_BLOCKED",
      "The month end cannot go on", { reasons: reasonLine(plan.blocked) });
  }
}

/** Any finance grant reads a plan; amounts follow view-pay-cost. */
export async function dryRunMonthEnd(tx: Db, key: CompanyKey,
  p: Principal, s: Stamp, input: MonthEndInput): Promise<PlanView> {
  if (!p.isOwner && p.grants.size === 0) {
    throw new CodedError("GRANT_REQUIRED",
      "This needs a finance grant on this entity");
  }
  return viewOf(await planMonthEnd(tx, key, p, s, input), p);
}

/** Step one: the dry run is kept as a prepared month end. */
export async function prepareMonthEnd(tx: Db, key: CompanyKey,
  p: Principal, s: Stamp, input: MonthEndInput)
  : Promise<{ id: string; view: PlanView }> {
  assertGrant(p, "prepare");
  await lockHead(tx, p.companyId, p.entityId);
  const [y, m] = ymOf(input.period);
  const [live] = await tx.query(
    `SELECT 1 FROM month_end_runs WHERE company_id = $1 AND entity_id = $2
       AND period_year = $3 AND period_month = $4
       AND status <> 'declined'`, [p.companyId, p.entityId, y, m]);
  if (live !== undefined) {
    throw new CodedError("MONTH_END_EXISTS",
      "This month already has a month end: decline it to prepare again");
  }
  const plan = await planMonthEnd(tx, key, p, s, input);
  refuseIfBlocked(plan);
  const id = s.newId();
  await tx.query(
    `INSERT INTO month_end_runs (id, company_id, entity_id, period_year,
       period_month, method, supplied_gratuity, gratuity_opening,
       gratuity_closing, leave_opening, leave_closing, adjustment_closing,
       plan_hash, detail_enc, prepared_by, prepared_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
       $15, $16)`,
    [id, p.companyId, p.entityId, y, m, plan.method,
      plan.suppliedGratuity, plan.opening.gratuity,
      plan.closingTotal.gratuity, plan.opening.leave,
      plan.closingTotal.leave, plan.adjustmentClosing, plan.hash,
      sealBalances(key, p.companyId, "month_end_runs", id, plan.closing),
      p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.month-end-prepared",
    entityType: "ledger-entity", entityId: p.entityId, data: {} });
  return { id, view: viewOf(plan, p) };
}

/** Step two: a different person signs off exactly what was prepared. */
export async function signOffMonthEnd(tx: Db, p: Principal, s: Stamp,
  id: string, planHash: string): Promise<void> {
  assertGrant(p, "approve");
  assertStepUp(p);
  await lockHead(tx, p.companyId, p.entityId);
  const r = await loadRun(tx, p, id);
  if (r.status !== "prepared") {
    throw new CodedError("MONTH_END_NOT_WAITING",
      "This month end is not waiting for a sign-off");
  }
  if (r.prepared_by === p.userId) {
    throw new CodedError("SOD_REFUSED",
      "You prepared this month end, so you cannot sign it off");
  }
  if (r.plan_hash !== planHash) {
    throw new CodedError("DRY_RUN_STALE",
      "That is not the month end that was prepared");
  }
  await tx.query(
    `UPDATE month_end_runs SET status = 'signed-off', decided_by = $4,
       decided_at = $5, step_up_checked = true
     WHERE company_id = $1 AND entity_id = $2 AND id = $3`,
    [p.companyId, p.entityId, id, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.month-end-signed-off",
    entityType: "ledger-entity", entityId: p.entityId, data: {} });
}

/** A waiting or signed-off month end is declined; it is never edited. */
export async function declineMonthEnd(tx: Db, p: Principal, s: Stamp,
  id: string): Promise<void> {
  assertGrant(p, "approve");
  await lockHead(tx, p.companyId, p.entityId);
  const r = await loadRun(tx, p, id);
  if (r.status !== "prepared" && r.status !== "signed-off") {
    throw new CodedError("MONTH_END_NOT_WAITING",
      "This month end is already decided");
  }
  await tx.query(
    `UPDATE month_end_runs SET status = 'declined'
     WHERE company_id = $1 AND entity_id = $2 AND id = $3`,
    [p.companyId, p.entityId, id]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.month-end-declined",
    entityType: "ledger-entity", entityId: p.entityId, data: {} });
}

/**
 * The mirror of an accrual on the first day of the next period, by the
 * posting worker: linked by `reverses_id`, so a journal is reversed
 * once whatever happens (the database refuses a second reversal).
 */
async function reverseOn(tx: Db, wp: Principal, s: Stamp,
  journalId: string, date: string): Promise<string> {
  const { header } = await loadJournal(tx, wp.companyId, journalId);
  const at = await place(tx, wp, s, "reversal", date, journalId);
  const posted = await insertReversal(tx, { companyId: wp.companyId,
    userId: wp.userId, at: s.at, newId: s.newId }, journalId,
  { origin: "system", postingDate: at.postingDate,
    originalPeriod: at.originalPeriod,
    memo: `Automatic reversal of ${header.series}-${header.number}` });
  if (at.exceptionId !== null) {
    await useException(tx, wp, s, at.exceptionId, posted.id);
  }
  return posted.id;
}

export interface BookedMonthEnd {
  id: string;
  reversed: number;
  posted: number;
}

/**
 * Step three: the posting. The plan is recomputed from the people and
 * the books as they are now and must hash the same as the one signed
 * off, so what was signed off is what posts. Due accruals reverse first,
 * dated the first of this month; then each item goes to the outbox with
 * the preparer and the signer behind it and the posting worker posts
 * it. Any exception undoes the whole booking (one transaction).
 */
export async function bookMonthEnd(tx: Db, key: CompanyKey, p: Principal,
  s: Stamp, id: string, input: MonthEndInput): Promise<BookedMonthEnd> {
  assertGrant(p, "post");
  assertStepUp(p);
  await lockHead(tx, p.companyId, p.entityId);
  const run = await loadRun(tx, p, id);
  if (run.status === "booked") {
    return { id, reversed: 0, posted: 0 };
  }
  if (run.status !== "signed-off" || run.decided_by === null) {
    throw new CodedError("NOT_SIGNED_OFF",
      "This month end has not been signed off");
  }
  if (periodOfRow(run) !== input.period) {
    throw new CodedError("DRY_RUN_STALE", "Wrong month for this booking");
  }
  const plan = await planMonthEnd(tx, key, p, s, input);
  refuseIfBlocked(plan);
  if (plan.hash !== run.plan_hash) {
    throw new CodedError("DRY_RUN_STALE",
      "The figures changed since sign-off: decline and prepare again");
  }
  const worker = await pinnedWorker(tx, p.companyId);
  if (worker === null) {
    throw new CodedError("POSTING_WORKER_MISSING",
      "The posting worker is not set up for this company");
  }
  const wp = await loadPrincipal(tx, { companyId: p.companyId,
    entityId: p.entityId, userId: worker, mfa: false, now: s.at });
  const ids: string[] = [];
  for (const j of plan.reversals) {
    ids.push(await reverseOn(tx, wp, s, j, `${input.period}-01`));
  }
  if (ids.length > 0) await buildGlBatch(tx, wp, s, ids);
  const events: string[] = [];
  for (const i of plan.items) {
    const w = await writePostingEvent(tx, key, { companyId: p.companyId,
      entityId: p.entityId, sourceType: MONTH_END_SOURCE[i.event]!,
      sourceId: `${p.entityId}:${input.period}`, revision: 1,
      event: i.event, entryDate: plan.entryDate,
      payload: payloadOfItem(i), preparedBy: run.prepared_by,
      signedOffBy: run.decided_by, at: s.at, newId: s.newId });
    events.push(w.id);
    for (const sc of i.schedules) {
      await tx.query(
        `INSERT INTO schedule_postings (company_id, entity_id,
           schedule_id, period_year, period_month, amount, run_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`, [p.companyId, p.entityId,
          sc.id, ...ymOf(input.period), sc.amount, id]);
    }
  }
  await tx.query(
    `UPDATE month_end_runs SET status = 'booked', booked_by = $4,
       booked_at = $5 WHERE company_id = $1 AND entity_id = $2
       AND id = $3`, [p.companyId, p.entityId, id, p.userId, s.at]);
  const posted = await runPosting(tx, key, s, p.companyId, p.entityId,
    p.userId);
  const mine = posted.exceptions.filter((x) => events.includes(x.eventId));
  if (mine.length > 0) {
    throw new CodedError("MONTH_END_POSTING_FAILED",
      "A month-end journal could not post", { reasons: mine.map((x) =>
        `${x.code} ${x.detail}`).join("; ") });
  }
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.month-end-booked",
    entityType: "ledger-entity", entityId: p.entityId, data: {} });
  return { id, reversed: ids.length, posted: events.length };
}
