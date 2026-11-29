import { fils, mulDiv, type Fils } from "@payroll/engine";
import { askRows } from "../asks/model";
import { bonusStatus } from "../demo/bonus-state";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";

/**
 * What the people at the desk have decided in this session that the
 * next pay run must carry (24ap). Pure: it reads the store and two
 * lists of the company's own records, and names each effect once.
 * The engine part (payfx/engine.ts) turns them into payslips.
 */
export type FxKind = "claim" | "correction" | "loan" | "advance" |
  "fine" | "bonus";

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
}

export interface FxContext {
  fines: readonly { id: string; employeeId: string; amount: Fils;
    offence: string }[];
  bonusRows: readonly { employeeId: string; net: Fils;
    bonus: Fils }[];
}

type Src = Pick<DemoState, "catAsks" | "askMarks" | "payRequests" |
  "decided" | "fineDecisions" | "bonusRuns">;

/** Every decided effect, in the order it was decided in the store. */
export function fxItems(s: Src, c: FxContext): FxItem[] {
  const out: FxItem[] = [];
  for (const a of askRows(s)) {
    if (a.type !== "expense" || a.claim === undefined ||
      a.progress.state !== "ready") continue;
    out.push({ id: a.id, kind: "claim", employeeId: a.employeeId,
      label: `Expense claim: ${a.claim.kind}`, amount: a.claim.amount,
      direction: "pay", wage: false, months: null, principal: null,
      href: hrefOf("pay-run", "expenses") });
  }
  for (const r of s.payRequests) {
    if (r.withdrawn || s.decided[r.approvalId] !== "approve") continue;
    if (r.kind === "correction") {
      out.push({ id: r.id, kind: "correction", employeeId: r.employeeId,
        label: `Pay correction: ${r.month ?? ""}`, amount: r.amount,
        direction: "pay", wage: true, months: null, principal: null,
        href: hrefOf("pay-run", "corrections", r.id) });
    } else if (r.kind === "loan" || r.kind === "advance") {
      const months = r.months ?? 1;
      out.push({ id: r.id, kind: r.kind, employeeId: r.employeeId,
        label: r.kind === "loan" ? "Loan repayment"
          : "Salary advance repayment",
        amount: mulDiv(r.amount, 1n, BigInt(months), "HALF_UP"),
        direction: "take", wage: false, months, principal: r.amount,
        href: hrefOf("pay-run", "loans", r.id) });
    }
  }
  for (const f of c.fines) {
    if (s.fineDecisions[f.id]?.choice !== "recover") continue;
    out.push({ id: f.id, kind: "fine", employeeId: f.employeeId,
      label: `Traffic fine: ${f.offence}`, amount: f.amount,
      direction: "take", wage: false, months: null, principal: null,
      href: hrefOf("pay-run", "fines", f.id) });
  }
  for (const run of s.bonusRuns) {
    if (bonusStatus(run) !== "signed") continue;
    for (const id of run.ids) {
      const row = c.bonusRows.find((x) => x.employeeId === id);
      if (row === undefined) continue;
      // The bonus is paid net of any deduction (the plan's own figure).
      out.push({ id: `${run.id}:${id}`, kind: "bonus", employeeId: id,
        label: `Bonus: ${run.label}`, amount: fils(row.net),
        direction: "pay", wage: true, months: null, principal: null,
        href: hrefOf("pay-run", "bonus", run.id) });
    }
  }
  return out;
}
