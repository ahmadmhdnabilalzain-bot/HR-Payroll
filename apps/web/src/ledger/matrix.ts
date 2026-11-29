import {
  BUILTIN_RULES,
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
 * them here as plain data. The expense row is an interface only: the
 * spec gives no account for a claim's category, so the demo posts
 * nothing for a claim until the owner decides that map.
 */
export type EventKey = "pay-run" | "salary-file" | "stmt-match" |
  "final-settlement" | "expense-claim";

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
    { event: "expense-claim", series: "EX", ruleId: "expense-claim",
      ruleVersion: 1, signer: "gm", live: false,
      lines: [{ account: "coded", side: "debit", holds: "term.claim" },
        { account: "2130", side: "credit", holds: "term.claim" }] },
  ];
}

/** The built-in pay-run rule, as the engine evaluates it. */
export const PAY_RULE: PostingRule = builtin("pay-run");
export const SETTLE_RULE: PostingRule = builtin("final-settlement");
