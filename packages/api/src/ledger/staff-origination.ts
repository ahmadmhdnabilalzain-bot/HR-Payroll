import { amountOpener } from "../payroll/deduction-seal";
import {
  ledgerFils,
  originationEvent,
  type OriginationKind,
} from "@payroll/engine";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { dubaiDate } from "../time/dubai";
import { companyKeyOf, payloadOf, writePostingEvent } from "./outbox";
import { activeEntityCount, payrollEntity } from "./payroll-events";

/**
 * The origination side of what staff owe the company (LEDGER 24bg
 * audit). The pay run credits 1110 and 1130 when it takes an
 * instalment; this queues the debit when the loan is paid out or the
 * charge is booked, as one outbox event posted by the worker like every
 * other. The ledger never imports payroll: a payroll or leave module
 * calls this with plain values.
 *
 * Queued once per source (the revision is 1). A company with no ledger
 * entity, or with more than one active entity, queues nothing and
 * returns false: creating a loan must not be blocked by the books, and
 * `backfillOriginationPosting` queues what was missed.
 */
export interface Origination {
  kind: OriginationKind;
  /** `pay-deduction` or `leave-advance`. */
  sourceType: string;
  sourceId: string;
  /** Fils, above zero. */
  amount: bigint;
  /** YYYY-MM-DD: the day it was paid out or booked. */
  date: string;
  /** The one person behind it: it has no second signer. */
  by: string;
}

/** The deduction kinds that have an origination, and its kind. */
export function originationKindOf(deductionKind: string)
  : OriginationKind | null {
  switch (deductionKind) {
    case "loan": return "loan";
    // Pay paid in excess and owed back: a receivable like an advance.
    case "overpayment": return "advance";
    case "violation":
    case "damage": return "fine";
    default: return null;
  }
}

export async function queueOrigination(tx: Db, deps: HandlerDeps,
  companyId: string, o: Origination, at: string): Promise<boolean> {
  if (o.amount <= 0n) return false;
  if (await activeEntityCount(tx, companyId) !== 1) return false;
  const entityId = await payrollEntity(tx, companyId);
  if (entityId === null) return false;
  const input = originationEvent(o.kind, ledgerFils(o.amount));
  const r = await writePostingEvent(tx, await companyKeyOf(tx, deps,
    companyId), { companyId, entityId, sourceType: o.sourceType,
    sourceId: o.sourceId, revision: 1, event: "staff-origination",
    entryDate: o.date, payload: payloadOf(input.groups), preparedBy: o.by,
    signedOffBy: o.by, at, newId: deps.newId });
  return r.inserted;
}

/**
 * Queues the origination of every loan and charge made before the
 * company had a single ledger entity. Safe to repeat: an event is
 * unique by company, source type, source id and revision. Returns the
 * deduction ids queued.
 */
export async function backfillOriginationPosting(tx: Db, deps: HandlerDeps,
  companyId: string, at: string): Promise<string[]> {
  const rows = await tx.query<{ id: string; kind: string;
    amount_fils: bigint | null; instalment_fils: bigint | null;
    amount_enc: string | null; instalment_enc: string | null;
    created_by: string; created_at: string }>(
    `SELECT d.id, d.kind, d.amount_fils, d.instalment_fils, d.amount_enc,
       d.instalment_enc, d.created_by, d.created_at
     FROM pay_deductions d
     WHERE d.company_id = $1 AND d.kind IN ('loan', 'violation',
       'damage', 'overpayment')
       AND NOT EXISTS (SELECT 1 FROM posting_events e
         WHERE e.company_id = d.company_id
           AND e.source_type = 'pay-deduction'
           AND e.source_id = d.id::text)
     ORDER BY d.created_at, d.id`, [companyId]);
  const open = await amountOpener(tx, deps, companyId);
  const done: string[] = [];
  for (const r of rows) {
    const kind = originationKindOf(r.kind);
    if (kind === null) continue;
    const queued = await queueOrigination(tx, deps, companyId, { kind,
      sourceType: "pay-deduction", sourceId: r.id,
      amount: open(r).amount,
      date: dubaiDate(new Date(r.created_at)),
      by: r.created_by }, at);
    if (queued) done.push(r.id);
  }
  return done;
}
