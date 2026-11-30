import {
  EngineError,
  ruleInForce,
  evaluateRule,
  type PostingEventType,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { place, postSystemJournal, reverseSystemJournal }
  from "./entry";
import { buildGlBatch } from "./gl-batch";
import { postClaimVoid } from "./expense-void";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { inputOf, openPayload, type EventPayload } from "./outbox";
import { pinnedWorker } from "./posting-worker";
import { loadPrincipal, type Principal } from "./principal";
import { accountFacts, activeRules, ensureBuiltinRules } from
  "./rules-store";

interface EventRow {
  id: string;
  source_type: string;
  source_id: string;
  revision: number;
  event: PostingEventType;
  entry_date: string;
  payload_enc: string;
  prepared_by: string;
  signed_off_by: string;
}

export interface PostingException {
  eventId: string;
  code: string;
  detail: string;
}

export interface PostingRunResult {
  posted: number;
  /** Of those, how many replaced an earlier revision (a reversal too). */
  reposted: number;
  exceptions: PostingException[];
}

const EVENT_COLS = `e.id, e.source_type, e.source_id, e.revision, e.event,
  e.entry_date, e.payload_enc, e.prepared_by, e.signed_off_by`;

const PAYROLL_KINDS = ["pay-run", "final-settlement"];

/**
 * An event (`posting_events e`) not yet posted: it has no journal. The
 * posting command and the close checklist read the same predicate.
 */
export const UNPOSTED_EVENT = `NOT EXISTS (SELECT 1 FROM posting_journals pj
  WHERE pj.company_id = e.company_id AND pj.event_id = e.id)`;

async function pending(tx: Db, companyId: string, entityId: string)
  : Promise<EventRow[]> {
  return tx.query<EventRow>(
    `SELECT ${EVENT_COLS} FROM posting_events e
     WHERE e.company_id = $1 AND e.entity_id = $2
       AND ${UNPOSTED_EVENT}
     ORDER BY e.source_type, e.source_id, e.revision, e.created_at, e.id`,
    [companyId, entityId]);
}

/** The journal of the latest earlier revision of this source, if any. */
async function previous(tx: Db, companyId: string, e: EventRow)
  : Promise<{ journalId: string; revision: number } | null> {
  const [r] = await tx.query<{ journal_id: string; revision: number }>(
    `SELECT pj.journal_id, x.revision FROM posting_events x
     JOIN posting_journals pj ON pj.company_id = x.company_id
       AND pj.event_id = x.id
     WHERE x.company_id = $1 AND x.source_type = $2 AND x.source_id = $3
       AND x.revision < $4
       AND NOT EXISTS (SELECT 1 FROM journals r WHERE r.company_id = $1
         AND r.reverses_id = pj.journal_id)
     ORDER BY x.revision DESC LIMIT 1`,
    [companyId, e.source_type, e.source_id, e.revision]);
  return r === undefined ? null
    : { journalId: r.journal_id, revision: r.revision };
}

async function raise(tx: Db, p: Principal, s: Stamp, e: EventRow,
  code: string, detail: string, into: PostingException[]): Promise<void> {
  await tx.query(
    `INSERT INTO posting_exceptions (id, company_id, entity_id, event_id,
       code, detail, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (company_id, event_id) WHERE status = 'open'
     DO NOTHING`,
    [s.newId(), p.companyId, p.entityId, e.id, code, detail.slice(0, 200),
      s.at]);
  into.push({ eventId: e.id, code, detail });
}

const BILL_KINDS = ["bill", "bill-credit-note"];
/** Claim events also keep off the pay-confidential accounts (24bn). */
const CLAIM_KINDS = ["expense-claim", "expense-paid"];

const MEMO: Partial<Record<PostingEventType, string>> = {
  "pay-run": "Pay run", "final-settlement": "Final settlement",
  "pay-run-correction": "Pay run correction", bill: "Supplier bill",
  "bill-credit-note": "Supplier credit note",
  "accrual-run": "Provision movement",
  "accrual-adjustment": "Actuarial difference",
  "payroll-accrual": "Payroll accrual",
  "prepayment-release": "Prepaid release",
  "expense-accrual": "Expense accrual",
  "expense-claim": "Expense claim", "expense-claim-void":
    "Expense claim voided", "expense-paid": "Expense claims repaid",
  "salary-file-release": "Pay file released",
  "statement-match": "Pay file matched to the statement",
  "other-payment": "Other payment (not a payroll)",
  "other-payment-release": "Other payment released (not a payroll)",
  "staff-origination": "Staff loan, advance or charge" };

const memoOf = (e: EventRow) => `${MEMO[e.event] ?? e.event} ${
  e.entry_date.slice(0, 7)}`;

interface Checked {
  lines: ReturnType<typeof linesOf>;
  ruleId: string;
  ruleVersion: number;
  series: string;
  payload: EventPayload;
}

function linesOf(r: { lines: { accountCode: string; debit: bigint;
  credit: bigint; departmentId: string | null; taxCode?: string | null;
  vatAmount?: bigint | null }[] }) {
  return r.lines;
}

/**
 * Everything that can be known before a write: the rule in force, the
 * event's lines, the accounts, and where both the reversal of an
 * earlier revision and the new journal would land. Returns a value (a
 * code and a detail) when something is wrong, so the failure becomes a
 * queue row, never a database error in the request's one transaction.
 */
async function check(tx: Db, p: Principal, s: Stamp, key: CompanyKey,
  e: EventRow, prior: { journalId: string } | null)
  : Promise<Checked | { code: string; detail: string }> {
  const rule = ruleInForce(await activeRules(tx, p.companyId, p.entityId,
    e.event), e.entry_date);
  if (rule === null) return { code: "NO_RULE", detail: e.event };
  const payload = openPayload(key, p.companyId, e.id, e.payload_enc);
  const r = evaluateRule(rule, inputOf(e.event, payload));
  if (!r.ok) // The detail may hold totals (an unbalanced pair): never stored.
  return { code: `RULE_${r.code}`,
    detail: r.code === "UNBALANCED" || r.code === "NEGATIVE_TERM"
      ? "see the event" : r.detail };
  const accounts = await accountFacts(tx, p.companyId, p.entityId);
  if (BILL_KINDS.includes(e.event) &&
    r.lines.some((l) => l.taxCode === "UND")) {
    return { code: "TAX_NOT_DECIDED", detail: "UND" };
  }
  if (BILL_KINDS.includes(e.event) || CLAIM_KINDS.includes(e.event)) {
    const pay = r.lines.map((l) => l.accountCode).filter((c) =>
      accounts.get(c)?.class === "pay-confidential");
    if (pay.length > 0) {
      return { code: "BILL_ON_PAY_ACCOUNT", detail: [...new Set(pay)]
        .join(",") };
    }
  }
  const bad = r.lines.map((l) => l.accountCode).filter((c) =>
    accounts.get(c)?.active !== true);
  if (bad.length > 0) {
    return { code: "ACCOUNT_NOT_OPEN", detail: [...new Set(bad)].join(",") };
  }
  try {
    await place(tx, p, s, "system", e.entry_date, "-");
    if (prior !== null) {
      const [j] = await tx.query<{ posting_date: string }>(
        `SELECT posting_date FROM journals WHERE company_id = $1
           AND id = $2`, [p.companyId, prior.journalId]);
      await place(tx, p, s, "reversal", j!.posting_date, prior.journalId);
    }
  } catch (x) {
    if (x instanceof EngineError) {
      return { code: x.code, detail: e.entry_date.slice(0, 7) };
    }
    throw x;
  }
  return { lines: linesOf(r), ruleId: rule.id, ruleVersion: rule.version,
    series: rule.series, payload };
}

async function post(tx: Db, p: Principal, s: Stamp, key: CompanyKey,
  e: EventRow, ok: Checked, prior: { journalId: string } | null)
  : Promise<void> {
  const ids: string[] = [];
  if (prior !== null) {
    const rev = await reverseSystemJournal(tx, p, s, prior.journalId,
      `Reposted: ${memoOf(e)} revision ${e.revision}`);
    ids.push(rev.id);
  }
  const detail = ok.payload.detail === undefined ? null
    : JSON.stringify(ok.payload.detail);
  const posted = await postSystemJournal(tx, p, s, { entityId: p.entityId,
    series: ok.series, entryDate: e.entry_date, sourceType: e.source_type,
    sourceId: e.source_id, ruleId: ok.ruleId, ruleVersion: ok.ruleVersion,
    memo: memoOf(e), detail, lines: ok.lines.map((l) => ({
      accountCode: l.accountCode, debit: l.debit as never,
      credit: l.credit as never, departmentId: l.departmentId,
      ...(l.taxCode === undefined || l.taxCode === null ? {}
        : { taxCode: l.taxCode, vatAmount: (l.vatAmount ?? 0n) as never }),
    })) },
  key, { preparedBy: e.prepared_by, signedOffBy: e.signed_off_by });
  ids.push(posted.id);
  await tx.query(
    `INSERT INTO posting_journals (company_id, event_id, journal_id,
       rule_id, rule_version, posted_by, posted_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [p.companyId, e.id, posted.id, ok.ruleId, ok.ruleVersion, p.userId,
      s.at]);
  if (PAYROLL_KINDS.includes(e.event)) {
    await tx.query(
      `INSERT INTO payroll_postings (id, company_id, entity_id, pay_run_id,
         kind, revision, event_id, journal_id, reverses_journal_id,
         posted_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [s.newId(), p.companyId, p.entityId, e.source_id, e.event,
        e.revision, e.id, posted.id, prior?.journalId ?? null, s.at]);
  }
  if (BILL_KINDS.includes(e.event)) {
    await tx.query(
      `INSERT INTO bill_postings (company_id, bill_id, journal_id,
         rule_id, rule_version, posted_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [p.companyId, e.source_id, posted.id, ok.ruleId, ok.ruleVersion,
        s.at]);
    await tx.query(
      `UPDATE bills SET status = 'booked', booked_at = $3
       WHERE company_id = $1 AND id = $2 AND status = 'signed-off'`,
      [p.companyId, e.source_id, s.at]);
  }
  await buildGlBatch(tx, p, s, ids);
  await tx.query(
    `UPDATE posting_exceptions SET status = 'resolved', resolved_at = $3
     WHERE company_id = $1 AND event_id = $2 AND status = 'open'`,
    [p.companyId, e.id, s.at]);
}

/**
 * The posting command (spec 3.6): idempotent, safe to repeat, callable
 * by a person, a test or any scheduler. It posts every outbox event of
 * the entity that has no journal yet, as the company's pinned worker
 * (never as the caller), under the entity's head lock taken first, so
 * two runs at once never post one event twice (the primary key on
 * `posting_journals` is the backstop). A later revision of a source
 * reverses the journal of the one it replaces and posts its own, in one
 * transaction. What cannot post becomes an exception row naming the fix.
 */
export async function runPosting(tx: Db, key: CompanyKey, s: Stamp,
  companyId: string, entityId: string, callerId: string)
  : Promise<PostingRunResult> {
  const worker = await pinnedWorker(tx, companyId);
  if (worker === null) {
    throw new CodedError("POSTING_WORKER_MISSING",
      "The posting worker is not set up for this company");
  }
  const p = await loadPrincipal(tx, { companyId, entityId, userId: worker,
    mfa: false, now: s.at });
  await lockHead(tx, companyId, entityId);
  await ensureBuiltinRules(tx, companyId, entityId, worker, s.at);
  const out: PostingRunResult = { posted: 0, reposted: 0, exceptions: [] };
  for (const e of await pending(tx, companyId, entityId)) {
    const prior = await previous(tx, companyId, e);
    if (e.event === "expense-claim-void") {
      const v = await postClaimVoid(tx, p, s, e, prior);
      if (v !== null) {
        await raise(tx, p, s, e, v.code, v.detail, out.exceptions);
        continue;
      }
      out.posted += 1;
      out.reposted += 1;
      continue;
    }
    const ok = await check(tx, p, s, key, e, prior);
    if ("code" in ok) {
      await raise(tx, p, s, e, ok.code, ok.detail, out.exceptions);
      continue;
    }
    await post(tx, p, s, key, e, ok, prior);
    out.posted += 1;
    if (prior !== null) out.reposted += 1;
  }
  await appendAudit(tx, { companyId, at: s.at, actorUserId: callerId,
    action: "ledger.posting-run", entityType: "ledger-entity",
    entityId, data: { postedCount: out.posted,
      exceptionCount: out.exceptions.length } });
  return out;
}
