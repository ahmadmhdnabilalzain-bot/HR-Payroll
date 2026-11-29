import {
  BUILTIN_RULES,
  EXPENSE_CLAIM_RULE,
  EXPENSE_PAID_RULE,
  clearingRules,
  type PostingRule,
  type RuleLine,
} from "@payroll/engine";
import type { Mode } from "./accounts";

/**
 * The posting matrix (spec 3.6, Appendix B): which event posts which
 * accounts. Each row is one rule. The pay-run and final-settlement
 * rows are the engine's own built-in rules, and the salary-file and
 * statement rows are its two clearing rules (Appendix B), all read as
 * they are, so the demo and the API post by one list. The two expense
 * rows are the engine's own claim rules (ledger/expense-map.ts): the
 * claim's category names the account through the category map (Setup,
 * Expense accounts), the VAT shown on the receipt is held in 1415 and
 * nothing decides its recovery.
 */
export type EventKey = "pay-run" | "salary-file" | "stmt-match" |
  "final-settlement" | "expense-claim" | "expense-paid";

export type Signer = "gm" | "hr" | "system";

export interface MatrixLine {
  account: string;
  side: "debit" | "credit";
  /** What the line holds, as a words key (words.ts). */
  holds: string;
}

export interface MatrixRow {
  event: EventKey;
  /** The journal series it posts to. */
  series: string;
  ruleId: string;
  ruleVersion: number;
  /** Who makes the event happen in the demo. */
  signer: Signer;
  /** "live": the demo posts it; "interface": shown, not posted. */
  live: boolean;
  lines: MatrixLine[];
}

const TERM_WORD: Record<string, string> = {
  "earnings.basic": "term.basic",
  "earnings.housing-transport": "term.housing",
  "earnings.other-allowances": "term.allowances",
  "earnings.overtime": "term.overtime",
  "earnings.other-pay": "term.otherPay",
  "employer.social": "term.employer",
  "net.file": "term.netFile",
  "net.held": "term.netHeld",
  "social.security": "term.social",
  "deduction.loan": "term.loan",
  "deduction.fine": "term.fine",
  "deduction.other": "term.otherDed",
  "settlement.gratuity": "term.gratuity",
  "settlement.leave": "term.leave",
  "settlement.net": "term.settleNet",
  "bill.net": "term.claimNet",
  "bill.vat": "term.claimVat",
  "bill.gross": "term.claimGross",
  "release.owed": "term.netFile",
  "release.cleared": "term.netFile",
  "release.cash": "term.netFile",
};

const fromRule = (r: PostingRule): MatrixLine[] => r.lines.map(
  (l: RuleLine) => ({ account: l.account, side: l.side,
    holds: TERM_WORD[l.term] ?? "term.other" }));

const builtin = (id: string): PostingRule => {
  const r = BUILTIN_RULES.find((x) => x.id === id);
  if (r === undefined) throw new Error(`built-in rule ${id} is missing`);
  return r;
};

const clearing = (mode: Mode, id: string): PostingRule => {
  const r = clearingRules(mode === "B" ? "books" : "sub-ledger")
    .find((x) => x.id === id);
  if (r === undefined) throw new Error(`clearing rule ${id} is missing`);
  return r;
};

/** The rows, in the order a month runs. */
export function matrixOf(mode: Mode): MatrixRow[] {
  const pay = builtin("pay-run");
  const settle = builtin("final-settlement");
  const file = clearing(mode, "salary-file-release");
  const stmt = clearing(mode, "statement-match");
  return [
    { event: "pay-run", series: pay.series, ruleId: pay.id,
      ruleVersion: pay.version, signer: "gm", live: true,
      lines: fromRule(pay) },
    { event: "salary-file", series: file.series, ruleId: file.id,
      ruleVersion: file.version, signer: "hr", live: true,
      lines: fromRule(file) },
    { event: "stmt-match", series: stmt.series, ruleId: stmt.id,
      ruleVersion: stmt.version, signer: "system", live: true,
      lines: fromRule(stmt) },
    { event: "final-settlement", series: settle.series, ruleId: settle.id,
      ruleVersion: settle.version, signer: "gm", live: true,
      lines: fromRule(settle) },
    { event: "expense-claim", series: EXPENSE_CLAIM_RULE.series,
      ruleId: EXPENSE_CLAIM_RULE.id, ruleVersion: EXPENSE_CLAIM_RULE.version,
      signer: "gm", live: true, lines: fromRule(EXPENSE_CLAIM_RULE) },
    { event: "expense-paid", series: EXPENSE_PAID_RULE.series,
      ruleId: EXPENSE_PAID_RULE.id, ruleVersion: EXPENSE_PAID_RULE.version,
      signer: "hr", live: true, lines: fromRule(EXPENSE_PAID_RULE) },
  ];
}

/** The built-in pay-run rule, as the engine evaluates it. */
export const PAY_RULE: PostingRule = builtin("pay-run");
export const SETTLE_RULE: PostingRule = builtin("final-settlement");
