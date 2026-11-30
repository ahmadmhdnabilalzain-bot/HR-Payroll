import {
  fils,
  GRATUITY_PACKS,
  requireParam,
  selectPack,
  type GratuityAccrual,
  type GratuityLiability,
  type LiabilityRow,
} from "@payroll/engine";
import {
  count,
  money,
  text,
  type ExplainRule,
  type Explanation,
  type SourceStatus,
} from "../components/explain";
import type { Say } from "./words";

/**
 * The explain drawer for every figure on the page: a person's gratuity
 * at the end of the range, the total, and this month's accrual. The
 * working adds up (start, change, end), and the rules are the pack's
 * own values with their status, as the engine's trace names them.
 */
const KEYS = ["dailyWageDivisor", "tier1DaysPerYear", "tier2DaysPerYear",
  "minServiceYears", "partYearProRata", "capYearsOfWage"];

const asStatus = (s: string): SourceStatus =>
  s === "official" || s === "secondary" || s === "convention" ? s
    : "unsourced";

export function packRules(asOf: string, say: Say): ExplainRule[] {
  const pack = selectPack(GRATUITY_PACKS, asOf);
  return KEYS.map((k) => {
    const p = requireParam(pack, k);
    const status = asStatus(p.status);
    return { text: `${say("x.rule", { key: k })}: ${String(p.value)}`,
      status, statusLabel: null, citation: status === "unsourced" ? null
        : p.source?.note ?? `${p.packId} ${p.packVersion}` };
  });
}

export interface PersonFacts {
  name: string;
  joined: string;
  basic: bigint;
  workerClass: string;
}

export function personExplain(r: LiabilityRow, f: PersonFacts,
  l: GratuityLiability, day: (iso: string) => string, say: Say)
  : Explanation {
  return { id: `gratacc:${r.ref}`, title: say("x.title"), subject: f.name,
    summary: say("x.summary", { name: f.name, date: day(l.to),
      start: day(l.openingAsOf) }),
    result: { label: say("x.end"), value: money(fils(r.closing)) },
    inputs: [
      { label: say("x.joined"), value: text(day(f.joined)),
        from: say("x.from") },
      { label: say("x.basic"), value: money(fils(f.basic)),
        from: say("x.from") },
      { label: say("x.class"), value: text(f.workerClass),
        from: say("x.from") },
      { label: say("x.method"), value: text(say(`post.${l.method}`)),
        from: say("post.title") }],
    rules: packRules(l.to, say),
    steps: [
      { text: say("x.start"), value: money(fils(r.opening)), op: "add" },
      { text: say("x.change"), value: money(fils(r.change)), op: "add" },
      { text: say("x.end"), value: money(fils(r.closing)), op: "total" }],
    notComputed: r.outcome === "paid" ? []
      : [say(`out.${r.outcome}`)].filter((x) => x !== ""),
    scope: say("x.scope") };
}

export function totalExplain(l: GratuityLiability, day: (iso: string) =>
  string, name: (ref: string) => string, say: Say): Explanation {
  return { id: "gratacc:total", title: say("x.totalTitle"),
    subject: say("x.people", { n: l.rows.length }),
    summary: say("x.totalSummary", { date: day(l.to) }),
    result: { label: say("x.end"), value: money(fils(l.closing)) },
    inputs: [{ label: say("sum.people"), value: count(l.rows.length,
      say("x.people", { n: l.rows.length })), from: say("x.from") }],
    rules: packRules(l.to, say),
    steps: [...l.rows.map((r) => ({ text: name(r.ref),
      value: money(fils(r.closing)), op: "add" as const })),
    { text: say("col.total"), value: money(fils(l.closing)),
      op: "total" as const }],
    notComputed: [], scope: say("x.scope") };
}

export function runExplain(a: GratuityAccrual, day: (iso: string) =>
  string, name: (ref: string) => string, say: Say): Explanation {
  const net = a.up - a.down;
  return { id: `gratacc:run:${a.runId}`, title: say("post.xTitle"),
    subject: a.period,
    summary: say("post.xSummary", { end: day(a.asOf),
      start: day(a.openingAsOf ?? a.asOf) }),
    result: { label: say("col.change"), value: money(fils(net)) },
    inputs: [{ label: say("sum.people"), value: count(a.people.length,
      say("x.people", { n: a.people.length })), from: say("x.from") }],
    rules: packRules(a.asOf, say),
    steps: [
      { text: say("post.up"), value: money(fils(a.up)), op: "add" },
      { text: say("post.down"), value: money(fils(a.down)), op: "less" },
      { text: say("col.change"), value: money(fils(net)), op: "total" },
      { text: say("post.key", { key: a.key }) }],
    notComputed: a.flags.map((x) => `${name(x.ref)}: ${x.reason}`),
    scope: say("x.scope") };
}
