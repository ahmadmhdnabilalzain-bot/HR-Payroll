import {
  fils,
  statementsAccount,
  statementsJournalNumbers,
  type AccountFact,
  type StatementsJournal,
  type StatementsRow,
} from "@payroll/engine";
import { sumExplain, type Part } from "../../components/explain/sum";
import {
  money,
  text,
  type Explanation,
} from "../../components/explain/types";
import { formatMonth } from "../../i18n/format";
import type { Say } from "./words";

/** What the explain drawers need to know about the page. */
export interface Ctx {
  say: Say;
  lang: "en" | "ar";
  acct: (code: string) => string;
  period: string;
  journals: readonly StatementsJournal[];
  facts: readonly AccountFact[];
}

/** How a figure is built from an account's lines. */
export type Basis = "income" | "balance" | "cash";

const monthOf = (c: Ctx): string => formatMonth(c.period, c.lang);

/** The sign that turns debit minus credit into the figure shown. */
function signOf(c: Ctx, code: string, basis: Basis): bigint {
  if (basis === "cash") return -1n;
  const t = c.facts.find((f) => f.code === code)?.type;
  return t === "asset" || t === "expense" ? 1n : -1n;
}

/** "PR-0001, MJ-0003 and 2 more": the journals behind a figure. */
function listOf(c: Ctx, numbers: readonly string[]): string {
  if (numbers.length === 0) return c.say("ex.none");
  const shown = numbers.slice(0, 6).join(", ");
  return numbers.length <= 6 ? shown : `${shown} ${c.say("ex.more",
    { n: numbers.length - 6 })}`;
}

/**
 * The working behind one account's figure: the balance brought
 * forward (balance sheet only) and each journal's line, added up to
 * the figure the statement shows.
 */
export function accountExplain(c: Ctx, code: string, basis: Basis,
  title: string): Explanation {
  const a = statementsAccount(c.journals, code, c.period);
  const sign = signOf(c, code, basis);
  const parts: Part[] = [];
  if (basis === "balance" && a.opening !== 0n) {
    parts.push({ text: c.say("ex.forward"),
      value: money(fils(sign * a.opening)) });
  }
  for (const l of a.lines) {
    parts.push({ text: `${l.number} ${l.memo}`.trim(),
      value: money(fils(sign * (l.debit - l.credit))) });
  }
  const numbers = statementsJournalNumbers(c.journals, code, c.period,
    basis === "balance" ? "to-date" : "month");
  return sumExplain({ id: `books-statements:${basis}:${c.period}:${code}`,
    title, subject: c.acct(code),
    summary: c.say("ex.account.summary", { name: c.acct(code),
      month: monthOf(c) }),
    resultLabel: title, parts,
    inputs: [{ label: c.say("ex.journalsLabel"),
      value: text(listOf(c, numbers)), from: c.say("ex.fromLedger") }],
    rules: [{ text: c.say(basis === "cash" ? "ex.cashRule" : "ex.rule"),
      status: "convention", statusLabel: null,
      citation: c.say("ex.cite") }],
    notComputed: [c.say("ex.notComputed")],
    scope: c.say("ex.scope") });
}

/** A section's or a result's working: the accounts, added up. */
export function totalExplain(c: Ctx, id: string, title: string,
  rows: readonly { label: string; amount: bigint; less?: boolean }[])
  : Explanation {
  return sumExplain({ id: `books-statements:${id}:${c.period}`, title,
    subject: monthOf(c),
    summary: c.say("ex.section.summary", { what: title,
      month: monthOf(c) }),
    resultLabel: title,
    parts: rows.map((r): Part => ({ text: r.label,
      value: money(fils(r.amount)),
      ...(r.less === true ? { less: true } : {}) })),
    rules: [{ text: c.say("ex.rule"), status: "convention",
      statusLabel: null,
      citation: c.say("ex.cite") }],
    notComputed: [c.say("ex.notComputed")], scope: c.say("ex.scope") });
}

/** The rows of a section as parts of a total. */
export const partsOf = (c: Ctx, rows: readonly StatementsRow[]) =>
  rows.map((r) => ({ label: r.code === null ? r.name : c.acct(r.code),
    amount: r.amount }));
