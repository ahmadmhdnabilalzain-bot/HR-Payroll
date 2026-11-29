import {
  rollForwardOf,
  type AccrualMethod,
  type Balance,
  type RollForward,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { assertGrant, assertStepUp, type Principal } from "./principal";

/**
 * The tenant's accrual method and the provision balances (slice E).
 * Person-level balances are pay data: they are sealed with the company
 * key in the run and release rows and never appear in a journal line.
 * Totals sit in the clear, for the tie-out to 2210 and 2220.
 */
export async function currentMethod(tx: Db, companyId: string,
  entityId: string): Promise<AccrualMethod | null> {
  const [r] = await tx.query<{ method: AccrualMethod }>(
    `SELECT method FROM accrual_methods
     WHERE company_id = $1 AND entity_id = $2
     ORDER BY version DESC LIMIT 1`, [companyId, entityId]);
  return r?.method ?? null;
}

/**
 * The accounting policy, set by a close-period holder in a step-up
 * session. There is no default: until a method is set the provision
 * run is blocked with the reason. A change is a new version; earlier
 * runs keep the method they were booked under.
 */
export async function setAccrualMethod(tx: Db, p: Principal, s: Stamp,
  method: AccrualMethod): Promise<number> {
  assertGrant(p, "close-period");
  assertStepUp(p);
  await lockHead(tx, p.companyId, p.entityId);
  const [top] = await tx.query<{ v: number | null }>(
    `SELECT max(version) AS v FROM accrual_methods
     WHERE company_id = $1 AND entity_id = $2`, [p.companyId, p.entityId]);
  const version = (top?.v ?? 0) + 1;
  await tx.query(
    `INSERT INTO accrual_methods (company_id, entity_id, version, method,
       set_by, set_at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [p.companyId, p.entityId, version, method, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.accrual-method-set",
    entityType: "ledger-entity", entityId: p.entityId, data: {} });
  return version;
}

type Sealed = Record<string, { gratuity: string; leave: string }>;

const aadOf = (companyId: string, table: string, id: string) =>
  `${companyId}:${table}:detail_enc:${id}`;

export function sealBalances(key: CompanyKey, companyId: string,
  table: "month_end_runs" | "provision_releases", id: string,
  by: ReadonlyMap<string, Balance>): string {
  const out: Sealed = {};
  for (const [ref, b] of [...by.entries()].sort((a, c) =>
    a[0] < c[0] ? -1 : a[0] > c[0] ? 1 : 0)) {
    out[ref] = { gratuity: b.gratuity.toString(),
      leave: b.leave.toString() };
  }
  return key.encrypt(aadOf(companyId, table, id), JSON.stringify(out));
}

export function openBalances(key: CompanyKey, companyId: string,
  table: "month_end_runs" | "provision_releases", id: string,
  enc: string): Map<string, Balance> {
  const raw = JSON.parse(key.decrypt(aadOf(companyId, table, id), enc)) as
    Sealed;
  return new Map(Object.entries(raw).map(([ref, b]) => [ref,
    { gratuity: BigInt(b.gratuity), leave: BigInt(b.leave) }]));
}

export interface BookedRun {
  id: string;
  year: number;
  month: number;
  gratuityClosing: bigint;
  leaveClosing: bigint;
  adjustmentClosing: bigint;
  detailEnc: string;
}

/** The latest booked run on or before a period ("YYYY-MM"), or null. */
export async function latestBooked(tx: Db, companyId: string,
  entityId: string, before: string | null = null)
  : Promise<BookedRun | null> {
  const y = before === null ? 9999 : Number(before.slice(0, 4));
  const m = before === null ? 13 : Number(before.slice(5, 7));
  const [r] = await tx.query<{ id: string; period_year: number;
    period_month: number; gratuity_closing: bigint; leave_closing: bigint;
    adjustment_closing: bigint; detail_enc: string }>(
    `SELECT id, period_year, period_month, gratuity_closing,
       leave_closing, adjustment_closing, detail_enc FROM month_end_runs
     WHERE company_id = $1 AND entity_id = $2 AND status = 'booked'
       AND (period_year, period_month) < ($3, $4)
     ORDER BY period_year DESC, period_month DESC LIMIT 1`,
    [companyId, entityId, y, m]);
  return r === undefined ? null : { id: r.id, year: r.period_year,
    month: r.period_month, gratuityClosing: BigInt(r.gratuity_closing),
    leaveClosing: BigInt(r.leave_closing),
    adjustmentClosing: BigInt(r.adjustment_closing),
    detailEnc: r.detail_enc };
}

export interface HeldBalances {
  /** The booked run these balances stand on; null before the first. */
  runId: string | null;
  people: Map<string, Balance>;
  adjustment: bigint;
}

/**
 * Each person's provision now: the latest booked run's closing, less
 * what settlements have released since (they are written the moment a
 * settlement is approved, so a run never accrues a leaver again).
 */
export async function heldBalances(tx: Db, key: CompanyKey,
  companyId: string, entityId: string, before: string | null = null)
  : Promise<HeldBalances> {
  const run = await latestBooked(tx, companyId, entityId, before);
  if (run === null) {
    return { runId: null, people: new Map(), adjustment: 0n };
  }
  const people = openBalances(key, companyId, "month_end_runs", run.id,
    run.detailEnc);
  const rels = await tx.query<{ id: string; detail_enc: string }>(
    `SELECT id, detail_enc FROM provision_releases
     WHERE company_id = $1 AND entity_id = $2 AND run_id = $3
     ORDER BY created_at, id`, [companyId, entityId, run.id]);
  for (const r of rels) {
    for (const [ref, b] of openBalances(key, companyId,
      "provision_releases", r.id, r.detail_enc)) {
      const have = people.get(ref) ?? { gratuity: 0n, leave: 0n };
      people.set(ref, { gratuity: have.gratuity - b.gratuity,
        leave: have.leave - b.leave });
    }
  }
  for (const [ref, b] of people) {
    if (b.gratuity < 0n || b.leave < 0n) {
      throw new CodedError("PROVISION_NEGATIVE",
        "A provision balance is below zero", { ref });
    }
  }
  return { runId: run.id, people, adjustment: run.adjustmentClosing };
}

/**
 * Records what a settlement clears, in the approving transaction. The
 * source (the pay run) is written once; a repeat is a no-op. Only
 * called when a booked run exists, so a tenant that never accrues is
 * not touched by it.
 */
export async function recordRelease(tx: Db, key: CompanyKey,
  r: { companyId: string; entityId: string; sourceId: string;
    runId: string; released: ReadonlyMap<string, Balance>; at: string;
    newId: () => string }): Promise<boolean> {
  const id = r.newId();
  const rows = await tx.query<{ id: string }>(
    `INSERT INTO provision_releases (id, company_id, entity_id, source_id,
       run_id, detail_enc, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (company_id, entity_id, source_id) DO NOTHING
     RETURNING id`,
    [id, r.companyId, r.entityId, r.sourceId, r.runId,
      sealBalances(key, r.companyId, "provision_releases", id,
        r.released), r.at]);
  return rows.length === 1;
}

export interface TieOut {
  account: string;
  /** Credit less debit on the account, over every posted journal. */
  ledger: bigint;
  /** The latest booked closing, less releases written since. */
  books: bigint;
  difference: bigint;
}

/** What the settlements of one run's interval released, in total. */
async function releasedAgainst(tx: Db, key: CompanyKey, companyId: string,
  entityId: string, runId: string): Promise<Balance> {
  const rels = await tx.query<{ id: string; detail_enc: string }>(
    `SELECT id, detail_enc FROM provision_releases
     WHERE company_id = $1 AND entity_id = $2 AND run_id = $3`,
    [companyId, entityId, runId]);
  const out = { gratuity: 0n, leave: 0n };
  for (const r of rels) {
    for (const b of openBalances(key, companyId, "provision_releases",
      r.id, r.detail_enc).values()) {
      out.gratuity += b.gratuity;
      out.leave += b.leave;
    }
  }
  return out;
}

export interface TieOut {
  account: string;
  /** Credit less debit on the account, over every posted journal. */
  ledger: bigint;
  /** The latest booked closing, less releases written since. */
  books: bigint;
  difference: bigint;
}

/**
 * The balance on 2210 (and 2220) equals the books of the latest booked
 * run, less the releases taken since. A difference is an unposted
 * settlement or a manual journal on the account, and blocks the close
 * checklist (slice D).
 */
export async function provisionTieOut(tx: Db, key: CompanyKey,
  companyId: string, entityId: string): Promise<TieOut[]> {
  const run = await latestBooked(tx, companyId, entityId);
  const rel = run === null ? { gratuity: 0n, leave: 0n }
    : await releasedAgainst(tx, key, companyId, entityId, run.id);
  const bal = async (account: string): Promise<bigint> => {
    const [b] = await tx.query<{ n: bigint }>(
      `SELECT COALESCE(sum(l.credit) - sum(l.debit), 0) AS n
       FROM journal_lines l JOIN journals j ON j.company_id = l.company_id
         AND j.id = l.journal_id
       WHERE l.company_id = $1 AND j.entity_id = $2
         AND l.account_code = $3`, [companyId, entityId, account]);
    return BigInt(b!.n);
  };
  const want: [string, bigint][] = [
    ["2210", run === null ? 0n : run.gratuityClosing + run.adjustmentClosing
      - rel.gratuity],
    ["2220", run === null ? 0n : run.leaveClosing - rel.leave]];
  const out: TieOut[] = [];
  for (const [account, books] of want) {
    const ledger = await bal(account);
    out.push({ account, ledger, books, difference: ledger - books });
  }
  return out;
}

export interface RollForwardRow {
  period: string;
  gratuity: RollForward;
  leave: RollForward;
}

/**
 * Opening, charge, paid (settlements), adjustment and closing by
 * booked month, per balance (spec 3.4). Each month's opening is the
 * month before's closing; what settlements released in between is
 * "paid"; the charge is whatever else moved the computed balance; the
 * adjustment is the change in the actuarial difference. Every row
 * closes to that month's stored closing by construction, and the last
 * one ties to the ledger (`provisionTieOut`).
 */
export async function provisionRollForward(tx: Db, key: CompanyKey,
  companyId: string, entityId: string): Promise<RollForwardRow[]> {
  const runs = await tx.query<{ id: string; period_year: number;
    period_month: number; gratuity_closing: bigint; leave_closing: bigint;
    gratuity_opening: bigint; leave_opening: bigint;
    adjustment_closing: bigint }>(
    `SELECT id, period_year, period_month, gratuity_closing,
       leave_closing, gratuity_opening, leave_opening, adjustment_closing
     FROM month_end_runs WHERE company_id = $1 AND entity_id = $2
       AND status = 'booked' ORDER BY period_year, period_month`,
    [companyId, entityId]);
  const out: RollForwardRow[] = [];
  let prev: { id: string; g: bigint; l: bigint; a: bigint } | null = null;
  for (const r of runs) {
    const paid = prev === null ? { gratuity: 0n, leave: 0n }
      : await releasedAgainst(tx, key, companyId, entityId, prev.id);
    const og = prev?.g ?? 0n;
    const ol = prev?.l ?? 0n;
    const oa = prev?.a ?? 0n;
    const cg = BigInt(r.gratuity_closing);
    const cl = BigInt(r.leave_closing);
    const ca = BigInt(r.adjustment_closing);
    out.push({ period: `${r.period_year}-${String(r.period_month)
      .padStart(2, "0")}`,
    gratuity: rollForwardOf({ opening: og + oa, charge: cg - (og - paid
      .gratuity), paid: paid.gratuity, adjustment: ca - oa }),
    leave: rollForwardOf({ opening: ol, charge: cl - (ol - paid.leave),
      paid: paid.leave, adjustment: 0n }) });
    prev = { id: r.id, g: cg, l: cl, a: ca };
  }
  return out;
}
