import { fils, mulDiv, type Fils } from "@payroll/engine";
import type { Rule } from "./rules";

/**
 * The flags, pure: expense lines and the rule book in, the lines worth
 * a question out. No React, no clock, no ledger import, so the corporate
 * tax workings can call it later with the lines they already hold.
 *
 * Arithmetic (exact fils, bigint). A "full" rule disallows the line's
 * whole amount. A "share" rule allows `allowedBps` of ten thousand
 * parts of the line, rounded HALF UP (a half fil goes up, away from
 * zero for a credit) on the ALLOWED part; the disallowed part is the
 * amount less the allowed part, so the two always add to the line.
 * A line meets the FIRST rule (in book order) that names its account
 * or its tag, so no line is counted twice. A zero line is not flagged.
 */
export interface ExpenseLine {
  id: string;
  /** The journal number it sits in (no free text). */
  ref: string;
  account: string;
  /** Debit less credit: a credit note is negative. */
  amount: Fils;
  on: string;
  /** The ledger's own category tag, when it holds one. */
  tag: string | null;
  origin: "ledger" | "sample";
}

export interface Flag {
  line: ExpenseLine;
  rule: Rule;
  allowed: Fils;
  disallowed: Fils;
}

export interface RuleTotal {
  rule: Rule;
  lines: number;
  base: Fils;
  disallowed: Fils;
}

export function allowedOf(amount: Fils, rule: Rule): Fils {
  return rule.effect.kind === "full" ? fils(0n)
    : mulDiv(amount, BigInt(rule.effect.allowedBps), 10000n, "HALF_UP");
}

export const meets = (l: ExpenseLine, r: Rule): boolean =>
  r.accounts.includes(l.account) || (l.tag !== null &&
  r.tags.includes(l.tag));

export function disallowedFlags(lines: readonly ExpenseLine[],
  rules: readonly Rule[]): Flag[] {
  const out: Flag[] = [];
  for (const line of lines) {
    if (line.amount === 0n) continue;
    const rule = rules.find((r) => meets(line, r));
    if (rule === undefined) continue;
    const allowed = allowedOf(line.amount, rule);
    out.push({ line, rule, allowed,
      disallowed: fils(line.amount - allowed) });
  }
  return out.sort((a, b) => b.line.on.localeCompare(a.line.on) ||
    a.line.id.localeCompare(b.line.id));
}

/** The disallowed portion over all flags. */
export const disallowedTotal = (flags: readonly Flag[]): Fils =>
  fils(flags.reduce((n, f) => n + f.disallowed, 0n));

/** The total to look at, by rule, in book order (rules with lines). */
export function totalsByRule(flags: readonly Flag[],
  rules: readonly Rule[]): RuleTotal[] {
  return rules.map((rule): RuleTotal => {
    const mine = flags.filter((f) => f.rule.id === rule.id);
    return { rule, lines: mine.length,
      base: fils(mine.reduce((n, f) => n + f.line.amount, 0n)),
      disallowed: disallowedTotal(mine) };
  }).filter((t) => t.lines > 0);
}

/** "50%" for a share rule, "" for a full rule (a plain label). */
export const pctOf = (rule: Rule): string => rule.effect.kind === "full"
  ? "" : `${String(rule.effect.allowedBps / 100)}%`;
