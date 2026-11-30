// Month-end close, pure (LEDGER 24dm, FIN-009). Owner: the close folder.
// No clock, no db: the caller says what each step's evidence is.
import { nextPeriod } from "../ledger/periods";
import type { ReportAccountType } from "../ledger/report-types";

/** The seat that owns a step: HR, the General manager or finance. */
export type CloseOwner = "hr" | "gm" | "finance";

/** The closing steps, in the order a month is closed. The integrity
 * check is last because it checks everything the others posted. */
export const CLOSE_STEP_IDS = ["pay-run", "pay-file", "statement",
  "bills", "recurring", "journals", "accruals", "integrity"] as const;
export type CloseStepId = (typeof CLOSE_STEP_IDS)[number];

export interface CloseStepDef {
  id: CloseStepId;
  owner: CloseOwner;
  /** Steps that must be ticked first (the order rule). */
  needs: readonly CloseStepId[];
}

/**
 * The order rule: the pay run is posted before its file is cleared,
 * the file is cleared before the statement is matched; bills and
 * recurring journals come before the manual journals are signed off
 * (a late bill may need one); accruals are reviewed after the journals;
 * the integrity check runs last, on everything. Steps with no `needs`
 * (bills, recurring) may be done in any order among the first three.
 */
export const CLOSE_STEPS: readonly CloseStepDef[] = [
  { id: "pay-run", owner: "hr", needs: [] },
  { id: "pay-file", owner: "hr", needs: ["pay-run"] },
  { id: "statement", owner: "finance", needs: ["pay-file"] },
  { id: "bills", owner: "finance", needs: [] },
  { id: "recurring", owner: "finance", needs: [] },
  { id: "journals", owner: "gm", needs: ["bills", "recurring"] },
  { id: "accruals", owner: "finance", needs: ["journals"] },
  { id: "integrity", owner: "finance", needs: ["pay-run", "pay-file",
    "statement", "bills", "recurring", "journals", "accruals"] },
];

export const closeStepDef = (id: CloseStepId): CloseStepDef =>
  CLOSE_STEPS.find((s) => s.id === id) as CloseStepDef;

/**
 * What the books say about a step, before anyone ticks it:
 * `met` the books show it done, `unmet` not yet, `problem` the books
 * contradict it (a difference, a failed check), `manual` the books
 * cannot tell and a person says.
 */
export type CloseEvidence = "met" | "unmet" | "problem" | "manual";

export interface CloseTick {
  by: string;
  on: string;
}

export type CloseStatus = "done" | "waiting" | "blocked";

export interface CloseStepRow {
  id: CloseStepId;
  owner: CloseOwner;
  needs: readonly CloseStepId[];
  evidence: CloseEvidence;
  status: CloseStatus;
  /** Who and when, when ticked (kept even if blocked since). */
  tick: CloseTick | null;
}

export interface CloseChecklist {
  period: string;
  steps: CloseStepRow[];
  ready: boolean;
}

export interface CloseInput {
  period: string;
  evidence: Readonly<Record<CloseStepId, CloseEvidence>>;
  ticks: Readonly<Partial<Record<CloseStepId, CloseTick>>>;
}

/** A step is blocked when the books contradict it, done when ticked. */
export function closeChecklist(i: CloseInput): CloseChecklist {
  const steps = CLOSE_STEPS.map((d): CloseStepRow => {
    const tick = i.ticks[d.id] ?? null;
    const evidence = i.evidence[d.id];
    const status: CloseStatus = evidence === "problem" ? "blocked"
      : tick !== null ? "done" : "waiting";
    return { id: d.id, owner: d.owner, needs: d.needs, evidence, status,
      tick };
  });
  return { period: i.period, steps, ready: closeReady({ steps }) };
}

/** Every step done and none blocked. */
export const closeReady = (c: { steps: readonly CloseStepRow[] })
  : boolean => c.steps.every((s) => s.status === "done");

export const closeBlockedCount = (c: { steps: readonly
  CloseStepRow[] }): number =>
  c.steps.filter((s) => s.status === "blocked").length;

/** The codes a tick is refused with; the screen says each in words. */
export type CloseTickWhy = "close.order" | "close.evidence" |
  "close.problem" | "close.dependents" | "close.already" | "close.not-ticked";

/**
 * Why a step may not be ticked (or un-ticked), or null. No step out of
 * order; a step the books show as not met or in trouble is not ticked;
 * a ticked step cannot be un-ticked while a later step relies on it.
 */
export function closeWhyNotTick(c: CloseChecklist, id: CloseStepId,
  done: boolean): CloseTickWhy | null {
  const row = c.steps.find((s) => s.id === id) as CloseStepRow;
  if (done) {
    if (row.tick !== null) return "close.already";
    if (row.evidence === "problem") return "close.problem";
    if (row.evidence === "unmet") return "close.evidence";
    const first = row.needs.find((n) => (c.steps.find((s) =>
      s.id === n) as CloseStepRow).tick === null);
    return first === undefined ? null : "close.order";
  }
  if (row.tick === null) return "close.not-ticked";
  return c.steps.some((s) => s.tick !== null &&
    s.needs.includes(id)) ? "close.dependents" : null;
}

// ---- The opening-balance roll ---------------------------------------

/** One account of a period's closing trial balance. `closing` is
 * debit minus credit, in fils (a credit balance is negative). */
export interface CloseTbLine {
  code: string;
  type: ReportAccountType;
  closing: bigint;
}

export interface CloseOpeningLine {
  code: string;
  type: ReportAccountType;
  /** Debit minus credit, as in the closing. */
  balance: bigint;
}

export interface CloseRoll {
  /** The period the balances close; the next one opens with them. */
  from: string;
  to: string;
  /** Balance-sheet accounts, carried as they closed. */
  opening: CloseOpeningLine[];
  /** Profit (positive) or loss (negative) of the income and expense
   * accounts, carried to retained earnings as a SHOWN figure. It is a
   * computed carry, not a journal: nothing is posted. */
  resultCarry: bigint;
  /** Income and expense accounts that reset to nil. */
  reset: string[];
  /** The closing trial balance itself balanced (debits equal credits). */
  closingBalanced: boolean;
  /** The opening balances with the result carried balance. */
  openingBalanced: boolean;
}

const isBalanceSheet = (t: ReportAccountType): boolean =>
  t === "asset" || t === "liability" || t === "equity";

/**
 * Roll a closing trial balance into the next period's opening. Asset,
 * liability and equity accounts carry; income and expense accounts reset
 * and their net (credit minus debit) is the result carried to retained
 * earnings. Pure and deterministic: the same closing gives the same roll.
 */
export function closeRollOpening(period: string,
  tb: readonly CloseTbLine[]): CloseRoll {
  const opening = tb.filter((l) => isBalanceSheet(l.type) && l.closing !== 0n)
    .map((l) => ({ code: l.code, type: l.type, balance: l.closing }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const ie = tb.filter((l) => !isBalanceSheet(l.type));
  const resultCarry = -ie.reduce((n, l) => n + l.closing, 0n);
  const total = tb.reduce((n, l) => n + l.closing, 0n);
  const carried = opening.reduce((n, l) => n + l.balance, 0n);
  return { from: period, to: nextPeriod(period), opening, resultCarry,
    reset: ie.filter((l) => l.closing !== 0n).map((l) => l.code).sort(),
    closingBalanced: total === 0n,
    // Balance sheet debits less credits equals the result as a credit.
    openingBalanced: carried - resultCarry === 0n };
}

export interface CloseOpeningTrial {
  debit: bigint;
  credit: bigint;
  balanced: boolean;
}

/** The trial balance of the rolled opening: the carried accounts plus
 * the result shown as a credit (profit) or a debit (loss). */
export function closeOpeningTrial(r: CloseRoll): CloseOpeningTrial {
  let debit = 0n;
  let credit = 0n;
  for (const l of r.opening) {
    if (l.balance >= 0n) debit += l.balance; else credit -= l.balance;
  }
  if (r.resultCarry >= 0n) credit += r.resultCarry; else {
    debit -= r.resultCarry;
  }
  return { debit, credit, balanced: debit === credit };
}

export interface CloseOpeningDiff {
  code: string;
  rolled: bigint;
  statement: bigint;
}

/** The codes where the roll and the next period's opening in the
 * statements differ (empty when they agree). `statement` is debit
 * minus credit by account code; absent means nil. */
export function closeOpeningDiffs(r: CloseRoll,
  statement: ReadonlyMap<string, bigint>): CloseOpeningDiff[] {
  const rolled = new Map(r.opening.map((l) => [l.code, l.balance]));
  const codes = new Set([...rolled.keys(), ...statement.keys()]);
  return [...codes].sort().flatMap((code) => {
    const a = rolled.get(code) ?? 0n;
    const b = statement.get(code) ?? 0n;
    return a === b ? [] : [{ code, rolled: a, statement: b }];
  });
}
