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
import { buildLedger, type Journal, type JLine, type Ledger }
  from "./derive";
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

export type ClaimRowState = "before" | "posted" | "unposted" | "waiting" |
  "declined";

export interface ClaimRow {
  id: string;
  reference: string;
  /** Whose claim it is (the screen names them in its language). */
  employeeId: string;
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
  /** The reason in Arabic, for a seeded claim; empty otherwise. */
  reasonAr: string;
}

/**
 * The claim journals as the ledger builds them, from the claims and the
 * ledger's log alone (whether a claim journal is made reads nothing
 * else: its rule, the map and the months open). The Expense accounts
 * screen reads it without the pay chunks, so it never suspends.
 */
export function claimLedger(d: DemoData, s: DemoState, today: string,
  mode: Mode): Pick<Ledger, "byId"> {
  return buildLedger({ today, mode, run: "", runSigned: false,
    payLines: null, headcounts: new Map(), settlements: [],
    claims: claimsOf(d, s, null), log: s.ledgerLog,
    recon: { loaded: false, signed: false, file: null } });
}

/**
 * Every claim that reaches the ledger, or is on its way, or was not.
 * A booked or signed-off claim reads as posted only when `ledger` holds
 * its journal: with no open month the ledger makes none (derive.ts).
 */
export function claimRows(d: DemoData, s: DemoState, today: string,
  ledger: Pick<Ledger, "byId">): ClaimRow[] {
  const log = s.ledgerLog;
  const made = (id: string): string | null => {
    const j = `auto:claim:${id}`;
    return ledger.byId.has(j) ? j : null;
  };
  const booked = (id: string): boolean => log.some((e) =>
    e.kind === "claim-book" && e.claim === id);
  const seeds = SEED_CLAIMS.map((c): ClaimRow => {
    const category = categoryOfLabel(c.claim.kind);
    const done = c.state === "waiting" && booked(c.id);
    const ledgerId = seedClaimId(c.id);
    const account = resolveExpenseMap(category, c.state === "posted"
      ? c.decidedOn : today, c.state === "posted" ? {}
      : overridesFor(log, done ? ledgerId : null)).account;
    const journal = done ? made(ledgerId) : null;
    return { id: c.id, reference: c.reference, employeeId: c.employeeId,
      name: d.employee(c.employeeId).name.en, label: c.claim.kind,
      category, account, gross: c.claim.amount,
      state: done ? journal === null ? "unposted" : "posted"
        : c.state === "posted" ? "before" : c.state,
      journalId: c.state === "posted" ? `before:claim:${c.id}` : journal,
      bookable: c.state === "waiting" && !done ? c.id : null,
      decidedBy: c.decidedBy, decidedOn: c.decidedOn, reason: c.reason,
      reasonAr: c.reasonAr };
  });
  const seeded = new Set(SEED_CLAIMS.map((c) => seedClaimId(c.id)));
  const session = claimsOf(d, s, null).filter((c) => !seeded.has(c.id))
    .map((c): ClaimRow => ({ id: c.id, reference: c.id,
      employeeId: c.employeeId, name: c.name,
      label: c.label, category: c.category,
      account: resolveExpenseMap(c.category, today,
        overridesFor(log, c.id)).account, gross: c.gross,
      state: made(c.id) === null ? "unposted" : "posted",
      journalId: made(c.id), bookable: null,
      decidedBy: null, decidedOn: null, reason: "", reasonAr: "" }));
  return [...seeds, ...session];
}
