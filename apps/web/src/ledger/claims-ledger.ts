import {
  checkBalanced,
  evaluateRule,
  EXPENSE_CLAIM_RULE,
  EXPENSE_PAID_RULE,
  expenseClaimPosting,
  expensePaidEvent,
  ledgerFils,
  periodOf,
  resolveExpenseMap,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { accountsFor, type Mode } from "./accounts";
import { categoryOfLabel, claimsOf } from "./claims";
import { SEED_CLAIMS, seedClaimId, type SeedClaim } from "./claims-seed";
import type { Journal, JLine } from "./derive";
import { overridesFor } from "./mapLog";

/**
 * The claims as the ledger books them, pure. A seeded claim posted
 * before the demo has its two journals here, apart from the ledger:
 * they are history from before the demo's ledger began, so they are
 * listed and open on the Journals page but no total reads them (the
 * trial balance, the statements and the tax workings read
 * `Ledger.journals` only). Their numbers carry a "B" (before) so they
 * never share a number with a journal posted in the session.
 */
export const BEFORE_SERIES = { claim: "EXB", paid: "EPB" } as const;

const lineOf = (no: number, account: string, debit: bigint,
  credit: bigint): JLine => ({ no, account, debit: ledgerFils(debit),
  credit: ledgerFils(credit), department: null, note: "" });

function journal(c: SeedClaim, n: number, kind: "claim" | "paid",
  date: string, ruleId: string, lines: JLine[], name: string): Journal {
  return { id: `before:${kind}:${c.id}`, series: BEFORE_SERIES[kind],
    number: `${BEFORE_SERIES[kind]}-${String(n).padStart(4, "0")}`,
    origin: "system", source: kind === "claim" ? "expense-claim"
      : "expense-paid", detail: name, entryDate: date, postingDate: date,
    period: periodOf(date), originalPeriod: null, memo: c.reference,
    reason: null, preparedBy: null, signedBy: c.decidedBy, postedBy: null,
    reverses: null, reversedBy: null, ruleId, ruleVersion: 1, lines,
    total: checkBalanced(lines), rolledUp: false };
}

/** The journals of the seeded claims posted before the demo. */
export function beforeJournals(d: DemoData, mode: Mode): Journal[] {
  const open = (a: string): boolean => accountsFor(mode)
    .some((x) => x.code === a);
  const out: Journal[] = [];
  let n = 0;
  for (const c of SEED_CLAIMS.filter((x) => x.state === "posted")) {
    n += 1;
    const gross = c.claim.amount;
    const vat = c.claim.vat ?? 0n;
    const name = d.employee(c.employeeId).name.en;
    const post = expenseClaimPosting([{ category:
      categoryOfLabel(c.claim.kind), net: gross - vat, vat }], c.decidedOn,
    {}, open);
    const ev = evaluateRule(EXPENSE_CLAIM_RULE, post.event);
    if (ev.ok) {
      out.push(journal(c, n, "claim", c.decidedOn, EXPENSE_CLAIM_RULE.id,
        ev.lines.map((l, i) => lineOf(i + 1, l.accountCode, l.debit,
          l.credit)), name));
    }
    const paid = evaluateRule(EXPENSE_PAID_RULE, expensePaidEvent(gross));
    if (c.paidOn !== null && paid.ok) {
      out.push(journal(c, n, "paid", c.paidOn, EXPENSE_PAID_RULE.id,
        paid.lines.map((l, i) => lineOf(i + 1, l.accountCode, l.debit,
          l.credit)), name));
    }
  }
  return out;
}

export type ClaimRowState = "before" | "posted" | "waiting" | "declined";

export interface ClaimRow {
  id: string;
  reference: string;
  name: string;
  label: string;
  /** The map's category code. */
  category: string;
  /** The ledger account the category names. */
  account: string;
  gross: bigint;
  state: ClaimRowState;
  /** The claim journal to open, or null when none posted. */
  journalId: string | null;
  /** The seeded claim's own id when it may be booked, or null. */
  bookable: string | null;
  /** Who decided it and when, or null for a claim of this session. */
  decidedBy: string | null;
  decidedOn: string | null;
  reason: string;
}

/** Every claim that reaches the ledger, or is on its way, or was not. */
export function claimRows(d: DemoData, s: DemoState, today: string)
  : ClaimRow[] {
  const log = s.ledgerLog;
  const booked = (id: string): boolean => log.some((e) =>
    e.kind === "claim-book" && e.claim === id);
  const seeds = SEED_CLAIMS.map((c): ClaimRow => {
    const category = categoryOfLabel(c.claim.kind);
    const done = c.state === "waiting" && booked(c.id);
    const ledgerId = seedClaimId(c.id);
    const account = resolveExpenseMap(category, c.state === "posted"
      ? c.decidedOn : today, c.state === "posted" ? {}
      : overridesFor(log, done ? ledgerId : null)).account;
    return { id: c.id, reference: c.reference,
      name: d.employee(c.employeeId).name.en, label: c.claim.kind,
      category, account, gross: c.claim.amount,
      state: done ? "posted" : c.state === "posted" ? "before" : c.state,
      journalId: c.state === "posted" ? `before:claim:${c.id}`
        : done ? `auto:claim:${ledgerId}` : null,
      bookable: c.state === "waiting" && !done ? c.id : null,
      decidedBy: c.decidedBy, decidedOn: c.decidedOn, reason: c.reason };
  });
  const seeded = new Set(SEED_CLAIMS.map((c) => seedClaimId(c.id)));
  const session = claimsOf(d, s, null).filter((c) => !seeded.has(c.id))
    .map((c): ClaimRow => ({ id: c.id, reference: c.id, name: c.name,
      label: c.label, category: c.category,
      account: resolveExpenseMap(c.category, today,
        overridesFor(log, c.id)).account, gross: c.gross,
      state: "posted", journalId: `auto:claim:${c.id}`, bookable: null,
      decidedBy: null, decidedOn: null, reason: "" }));
  return [...seeds, ...session];
}
