import { fils, mulDiv, type Fils } from "@payroll/engine";
import { askRows } from "../asks/model";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { effectsOf } from "../leaveadv/model";
import { effectsOf as loanEffectsOf } from "../loanask/model";
import type { NextRun } from "./engine";

/**
 * What the people at the desk have decided in this session that the
 * next pay run must carry (24ap). Pure: it reads the store and two
 * lists of the company's own records, and names each effect once.
 * The engine part (payfx/engine.ts) turns them into payslips.
 */
export type FxKind = "claim" | "correction" | "loan" | "advance" |
  "fine";

export interface FxItem {
  id: string;
  kind: FxKind;
  employeeId: string;
  /** English label; screens put it through the tenant words. */
  label: string;
  /** A payment: its size. A deduction: the size asked for. */
  amount: Fils;
  direction: "pay" | "take";
  /** A wage payment is in gross pay; an expense repayment is not. */
  wage: boolean;
  /** Instalments, for a loan or an advance. */
  months: number | null;
  /** The sum lent, for a loan or an advance. */
  principal: Fils | null;
  /** Where the record lives. */
  href: string;
  /** The day the entry was made, which the cut-off day reads (24bk).
   * Absent or null: it follows its own schedule (a leave advance's
   * first month) and always joins the next run. */
  madeOn?: string | null;
}

export interface FxContext {
  /** The next run's pay month, "2026-11" (a leave advance's first
   * instalment falls in it or before). */
  nextMonthKey: string;
  fines: readonly { id: string; employeeId: string; amount: Fils;
    offence: string }[];
  bonusRows: readonly { employeeId: string; net: Fils;
    bonus: Fils }[];
}

type Src = Pick<DemoState, "catAsks" | "askMarks" | "payRequests" |
  "decided" | "fineDecisions" | "leaveAdv"> &
  Partial<Pick<DemoState, "loanAsk">>;

/** Every decided effect, in the order it was decided in the store. */
export function fxItems(s: Src, c: FxContext): FxItem[] {
  const out: FxItem[] = [];
  for (const a of askRows(s)) {
    if (a.type !== "expense" || a.claim === undefined ||
      a.progress.state !== "ready") continue;
    out.push({ id: a.id, kind: "claim", employeeId: a.employeeId,
      label: `Expense claim: ${a.claim.kind}`, amount: a.claim.amount,
      direction: "pay", wage: false, months: null, principal: null,
      href: hrefOf("pay-run", "expenses"), madeOn: a.sentOn });
  }
  for (const r of s.payRequests) {
    if (r.withdrawn || s.decided[r.approvalId] !== "approve") continue;
    if (r.kind === "correction") {
      out.push({ id: r.id, kind: "correction", employeeId: r.employeeId,
        label: `Pay correction: ${r.month ?? ""}`, amount: r.amount,
        direction: "pay", wage: true, months: null, principal: null,
        href: hrefOf("pay-run", "corrections", r.id),
        madeOn: r.requestedOn });
    } else if (r.kind === "loan" || r.kind === "advance") {
      const months = r.months ?? 1;
      out.push({ id: r.id, kind: r.kind, employeeId: r.employeeId,
        label: r.kind === "loan" ? "Loan repayment"
          : "Salary advance repayment",
        amount: mulDiv(r.amount, 1n, BigInt(months), "HALF_UP"),
        direction: "take", wage: false, months, principal: r.amount,
        href: hrefOf("pay-run", "loans", r.id),
        // A first deduction month named on the request is its schedule.
        madeOn: r.month === null ? r.requestedOn : null });
    }
  }
  // A leave salary advance signed off (24cf): recovered like an advance,
  // from the month its policy names. It is not paid through the run.
  for (const a of effectsOf(s.leaveAdv.items, c.nextMonthKey)) {
    out.push({ id: a.id, kind: "advance", employeeId: a.employeeId,
      label: "Leave salary advance repayment", amount: a.instalment,
      direction: "take", wage: false, months: a.months,
      principal: a.principal, href: hrefOf("leaveadv", a.id) });
  }
  // A loan asked for from the portal and signed off (24da row 30).
  for (const a of loanEffectsOf(s.loanAsk?.items ?? [], c.nextMonthKey)) {
    out.push({ id: a.id, kind: "loan", employeeId: a.employeeId,
      label: "Loan repayment", amount: a.instalment, direction: "take",
      wage: false, months: a.months, principal: a.principal,
      href: hrefOf("loanask", a.id) });
  }
  for (const f of c.fines) {
    const fd = s.fineDecisions[f.id];
    if (fd?.choice !== "recover") continue;
    out.push({ id: f.id, kind: "fine", employeeId: f.employeeId,
      label: `Traffic fine: ${f.offence}`, amount: f.amount,
      direction: "take", wage: false, months: null, principal: null,
      href: hrefOf("pay-run", "fines", f.id), madeOn: fd.on });
  }
  // A signed-off bonus run is NOT carried here: a second payment is an
  // Other payment, "Not a payroll" (LEDGER 24ba), listed and paid in
  // Other payments (otherpay/runs.ts), never in the next month's wages.
  return out;
}

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

/** The next run's journal view: both sides, always equal. */
export function nextJournal(n: NextRun, items: readonly FxItem[]) {
  const paying = new Set(n.people.filter((p) => p.paid)
    .map((p) => p.employeeId));
  const pay = (k: FxItem["kind"]): Fils => sum(items.filter((i) =>
    i.kind === k && paying.has(i.employeeId)).map((i) => i.amount));
  const debits: { account: string; amount: Fils }[] = [
    { account: "Salary cost: Expense repayments", amount: pay("claim") },
    { account: "Salary cost: Pay corrections", amount: pay("correction") },
    { account: "Net pay not paid out, taken from pay", amount: n.taken },
  ].filter((l) => l.amount !== 0n);
  const credits: { account: string; amount: Fils }[] = [
    { account: "Net pay paid out", amount: n.payments },
    { account: "Taken from pay: loans, advances and fines",
      amount: n.taken },
  ].filter((l) => l.amount !== 0n);
  const dr = sum(debits.map((l) => l.amount));
  const cr = sum(credits.map((l) => l.amount));
  return { month: n.month, debits, credits, total: dr,
    balanced: dr === cr };
}
