import { fils } from "@payroll/engine";
import { count, money, text, type Explanation } from
  "../components/explain";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";

/**
 * The workings behind every figure on a campaign page. Plain data for
 * the explain drawer; text arrives already in the page's language.
 */
const rule = (m: Mkt, k: WordKey) => ({ text: m.say(k),
  status: "convention" as const, statusLabel: null,
  citation: m.say("cmp.ex.cite") });

export const pct = (part: number, whole: number): string =>
  `${Math.round((part * 100) / whole)}%`;

/** A counted figure with the rules that shaped it. */
export function countEx(m: Mkt, o: { id: string; subject: string;
  title: string; n: number; summary: string; from: string;
  rules: WordKey[]; demo: boolean }): Explanation {
  const v = count(o.n, String(o.n));
  return { id: o.id, title: o.title, subject: o.subject,
    summary: o.summary, result: { label: o.title, value: v },
    inputs: [{ label: m.say("cmp.ex.rows"), value: v, from: o.from }],
    rules: o.rules.map((k) => rule(m, k)),
    steps: [{ text: o.summary, value: v }],
    notComputed: o.demo ? [m.say("cmp.ex.notReal")] : [],
    scope: m.say("cmp.ex.scope") };
}

/** A rate: a part over a whole, or undefined when the whole is zero. */
export function rateEx(m: Mkt, o: { id: string; subject: string;
  title: string; part: number; whole: number; partLabel: string;
  wholeLabel: string; from: string }): Explanation | undefined {
  if (o.whole <= 0) return undefined;
  const r = text(pct(o.part, o.whole));
  return { id: o.id, title: o.title, subject: o.subject,
    summary: m.say("cmp.ex.rate", { part: o.partLabel,
      whole: o.wholeLabel }),
    result: { label: o.title, value: r },
    inputs: [
      { label: m.say("cmp.ex.part"), value: count(o.part,
        `${o.partLabel}: ${o.part}`), from: o.from },
      { label: m.say("cmp.ex.whole"), value: count(o.whole,
        `${o.wholeLabel}: ${o.whole}`), from: o.from }],
    rules: [rule(m, "cmp.ex.ruleRate"), rule(m, "cmp.ex.ruleDemo")],
    steps: [{ text: `${o.part} / ${o.whole}`, value: r }],
    notComputed: [m.say("cmp.ex.notReal")],
    scope: m.say("cmp.ex.scope") };
}

/** The total of the spend entries, line by line. */
export function spendEx(m: Mkt, id: string, subject: string,
  rows: { on: string; note: string; amount: number }[],
): Explanation | undefined {
  if (rows.length === 0) return undefined;
  const total = fils(BigInt(rows.reduce((a, r) => a + r.amount, 0)));
  return { id, title: m.say("cmp.s.total"), subject,
    summary: m.say("cmp.s.sum"),
    result: { label: m.say("cmp.s.total"), value: money(total) },
    inputs: [{ label: m.say("cmp.ex.rows"), value: count(rows.length,
      String(rows.length)), from: m.say("cmp.ex.fromSpend") }],
    rules: [rule(m, "cmp.ex.ruleSpend")],
    steps: [...rows.map((r) => ({ text: m.say("cmp.ex.entry",
      { day: m.day(r.on), note: r.note }),
    value: money(fils(BigInt(r.amount))), op: "add" as const })),
    { text: m.say("cmp.s.total"), value: money(total),
      op: "total" as const }],
    notComputed: [], scope: m.say("cmp.ex.scope") };
}

/** Cost per lead: spend over leads, to the fil. */
export function cplEx(m: Mkt, id: string, subject: string, spend: number,
  leads: number, cpl: number): Explanation {
  const v = money(fils(BigInt(cpl)));
  return { id, title: m.say("cmp.cpl.title"), subject,
    summary: m.say("cmp.ex.ruleCpl"),
    result: { label: m.say("cmp.cpl.title"), value: v },
    inputs: [
      { label: m.say("cmp.cpl.spend"), value: money(fils(BigInt(spend))),
        from: m.say("cmp.ex.fromSpend") },
      { label: m.say("cmp.cpl.leads"), value: count(leads,
        String(leads)), from: m.say("cmp.ex.fromLeads") }],
    rules: [rule(m, "cmp.ex.ruleCpl"), rule(m, "cmp.ex.ruleSpend")],
    steps: [{ text: m.say("cmp.ex.ruleCpl"), value: v }],
    notComputed: [], scope: m.say("cmp.ex.scope") };
}
