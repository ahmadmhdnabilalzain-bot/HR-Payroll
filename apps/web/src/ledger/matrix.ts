import {
  BUILTIN_RULES,
  EXPENSE_CLAIM_RULE,
  EXPENSE_PAID_RULE,
  type PostingRule,
  type RuleLine,
} from "@payroll/engine";
import { cashAccount, type Mode } from "./accounts";

/**
 * The posting matrix (spec 3.6, Appendix B): which event posts which
 * accounts. Each row is one rule. The pay-run and final-settlement
 * rows are the engine's own built-in rules, read as they are; the
 * salary-file and statement rows are the two clearing steps of
 * Appendix B, which the engine has no event type for, so the demo holds
 * them here as plain data. The two expense rows are the engine's own
 * claim rules (ledger/expense-map.ts): the claim's category names the
 * account through the category map (Setup, Expense accounts), the VAT
 * shown on the receipt is held in 1415 and nothing decides its recovery.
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
};

const fromRule = (r: PostingRule): MatrixLine[] => r.lines.map(
  (l: RuleLine) => ({ account: l.account, side: l.side,
    holds: TERM_WORD[l.term] ?? "term.other" }));

const builtin = (id: string): PostingRule => {
  const r = BUILTIN_RULES.find((x) => x.id === id);
  if (r === undefined) throw new Error(`built-in rule ${id} is missing`);
  return r;
};

/** The rows, in the order a month runs. */
export function matrixOf(mode: Mode): MatrixRow[] {
  const pay = builtin("pay-run");
  const settle = builtin("final-settlement");
  return [
    { event: "pay-run", series: pay.series, ruleId: pay.id,
      ruleVersion: pay.version, signer: "gm", live: true,
      lines: fromRule(pay) },
    { event: "salary-file", series: "PF", ruleId: "salary-file-release",
      ruleVersion: 1, signer: "hr", live: true,
      lines: [{ account: "2110", side: "debit", holds: "term.netFile" },
        { account: "1090", side: "credit", holds: "term.netFile" }] },
    { event: "stmt-match", series: "BM", ruleId: "statement-matched",
      ruleVersion: 1, signer: "system", live: true,
      lines: [{ account: "1090", side: "debit", holds: "term.netFile" },
        { account: cashAccount(mode), side: "credit",
          holds: "term.netFile" }] },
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
