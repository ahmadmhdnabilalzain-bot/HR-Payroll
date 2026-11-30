import type { Fils } from "@payroll/engine";
import { count, money, text, type ExplainValue,
  type Explanation } from "../components/explain/types";
import { PRODUCT_NAME } from "../brand";
import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { weekStart } from "./calc";
import { pct } from "./explain";
import type { SocRow, WebRow } from "./model";
import type { Metric, Rule } from "./rules";
import { seedNameIn } from "./seed-names";
import { say, type WordKey } from "./words";

/**
 * Evaluating alert rules: pure, no clock. A week is a complete Monday to
 * Sunday week inside the dates of the data (a part week at either end is
 * left out). Every enabled rule is judged for each complete week.
 *
 * Crossing, stated once:
 *  - below: the week's value is LESS than the threshold. Equal does not
 *    cross.
 *  - above: the week's value is MORE than the threshold. Equal does not
 *    cross.
 *  - fallsByPct: the week fell by AT LEAST the threshold percent of the
 *    week before ("falls by 20 percent" crosses at exactly 20).
 *  - risesByPct: the week rose by AT LEAST the threshold percent.
 * A change needs a week before with a value above zero; otherwise it is
 * not computed (reported, never a division by zero). A rate of a week
 * with no reach is also not computed. Rate is in basis points of a
 * percent (engagements x 10,000 / reach); spend is whole fils.
 */
export interface Fired {
  ruleSeq: number;
  /** The Monday of the week that crossed. */
  weekStart: string;
  value: number;
  /** The week before's value, or null when there is none to compare. */
  compared: number | null;
  threshold: number;
}

export interface Skipped { ruleSeq: number; weekStart: string }

export interface Evaluation {
  fired: Fired[];
  /** Weeks a rule could not be worked out for. */
  notComputed: Skipped[];
  /** The last complete week of each kind of data (null when none). */
  lastWeek: { website: string | null; social: string | null };
}

const DAY = 86400000;
const stamp = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const isoOf = (t: number): string => new Date(t).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number): string =>
  isoOf(stamp(iso) + n * DAY);

/** The Mondays of the complete weeks the dates cover, oldest first. */
export function completeWeeks(dates: readonly string[]): string[] {
  const sorted = [...dates].sort();
  const from = sorted[0];
  const to = sorted[sorted.length - 1];
  if (from === undefined || to === undefined) return [];
  let start = weekStart(from);
  if (start < from) start = addDays(start, 7);
  const out: string[] = [];
  for (; addDays(start, 6) <= to; start = addDays(start, 7)) {
    out.push(start);
  }
  return out;
}

const byWeek = <R extends { date: string }>(rows: readonly R[])
  : Map<string, R[]> => {
  const m = new Map<string, R[]>();
  for (const r of rows) {
    const w = weekStart(r.date);
    m.set(w, [...(m.get(w) ?? []), r]);
  }
  return m;
};

const sum = (xs: readonly number[]): number => xs.reduce((n, x) => n + x, 0);

/** One week's figure of a metric from that week's rows; null when it
 * cannot be worked out (a rate with no reach, followers never given). */
export function figureOf(metric: Metric, web: readonly WebRow[],
  soc: readonly SocRow[]): number | null {
  switch (metric) {
    case "visits": return sum(web.map((r) => r.visits));
    case "unique": return sum(web.map((r) => r.unique));
    case "applications": return sum(web.map((r) => r.conversions ?? 0));
    case "reach": return sum(soc.map((r) => r.reach));
    case "engagements": return sum(soc.map((r) => r.engagements));
    case "posts": return sum(soc.map((r) => r.posts));
    case "spend": return sum(soc.map((r) => r.spendFils ?? 0));
    case "rate": {
      const reach = sum(soc.map((r) => r.reach));
      return reach <= 0 ? null
        : (sum(soc.map((r) => r.engagements)) * 10000) / reach;
    }
    case "followers": {
      const last = new Map<string, number>();
      [...soc].sort((a, b) => a.date.localeCompare(b.date))
        .forEach((r) => {
          if (r.followers !== null) last.set(r.platform, r.followers);
        });
      return last.size === 0 ? null : sum([...last.values()]);
    }
  }
}

function judge(rule: Rule, cur: number, prev: number | null)
  : boolean | null {
  const t = rule.threshold;
  switch (rule.compare) {
    case "below": return cur < t;
    case "above": return cur > t;
    case "fallsByPct": return prev === null || prev <= 0 ? null
      : (prev - cur) * 100 >= t * prev;
    case "risesByPct": return prev === null || prev <= 0 ? null
      : (cur - prev) * 100 >= t * prev;
  }
}

/** Every enabled rule for every complete week of its data. */
export function evaluateAll(rules: readonly Rule[],
  web: readonly WebRow[], soc: readonly SocRow[]): Evaluation {
  const groups = { website: byWeek(web), social: byWeek(soc) };
  const weeks = { website: completeWeeks(web.map((r) => r.date)),
    social: completeWeeks(soc.map((r) => r.date)) };
  const fired: Fired[] = [];
  const notComputed: Skipped[] = [];
  const fig = (rule: Rule, week: string): number | null => rule.data ===
    "website" ? figureOf(rule.metric, groups.website.get(week) ?? [], [])
    : figureOf(rule.metric, [], groups.social.get(week) ?? []);
  for (const rule of rules) {
    if (!rule.enabled) continue;
    weeks[rule.data].forEach((w, i) => {
      const cur = fig(rule, w);
      const before = weeks[rule.data][i - 1];
      const prev = before === undefined ? null : fig(rule, before);
      const hit = cur === null ? null : judge(rule, cur, prev);
      if (cur === null || hit === null) {
        notComputed.push({ ruleSeq: rule.seq, weekStart: w });
      } else if (hit) {
        fired.push({ ruleSeq: rule.seq, weekStart: w, value: cur,
          compared: prev, threshold: rule.threshold });
      }
    });
  }
  const order = (a: { weekStart: string; ruleSeq: number },
    b: { weekStart: string; ruleSeq: number }): number =>
    a.weekStart.localeCompare(b.weekStart) || a.ruleSeq - b.ruleSeq;
  return { fired: fired.sort(order), notComputed: notComputed.sort(order),
    lastWeek: { website: weeks.website[weeks.website.length - 1] ?? null,
      social: weeks.social[weeks.social.length - 1] ?? null } };
}

/** The crossings of every complete week (the current week and history). */
export function evaluate(rules: readonly Rule[], web: readonly WebRow[],
  soc: readonly SocRow[]): Fired[] {
  return evaluateAll(rules, web, soc).fired;
}

/** Is this crossing in the last complete week of its data? */
export const isCurrent = (f: Fired, rule: Rule, ev: Evaluation): boolean =>
  ev.lastWeek[rule.data] === f.weekStart;

// ---- Words about a rule and a crossing (no figure of spend as text). ----

const num = (n: number, lang: Lang): string => formatNumber(n, lang);

/** A threshold in words, or null for a spend amount (drawn as Money). */
export function thresholdText(rule: Rule, lang: Lang): string | null {
  const byPct = rule.compare === "fallsByPct" ||
    rule.compare === "risesByPct";
  if (byPct) return num(rule.threshold, lang);
  if (rule.metric === "spend") return null;
  if (rule.metric === "rate") return pct(rule.threshold / 10000, lang);
  return num(rule.threshold, lang);
}

/** What the rule watches, in a sentence. A spend amount is never put in
 * the text: with `money` the sentence stops where the amount goes (the
 * page draws it as Money), without it the sentence is complete. */
export function watchText(rule: Rule, lang: Lang, money = false): string {
  const metric = say(lang, `al.m.${rule.metric}` as WordKey);
  const n = thresholdText(rule, lang);
  const key = (k: string): WordKey => `al.w.${k}` as WordKey;
  switch (rule.compare) {
    case "below": case "above": return n !== null
      ? say(lang, key(rule.compare), { metric, n })
      : say(lang, key(money ? `${rule.compare}M`
        : `${rule.compare}S`), { metric });
    case "fallsByPct": return say(lang, key("falls"), { metric, n: n ?? "" });
    case "risesByPct": return say(lang, key("rises"), { metric, n: n ?? "" });
  }
}

/** Does the rule's threshold show as an amount of money? */
export const thresholdIsMoney = (rule: Rule): boolean =>
  rule.metric === "spend" && (rule.compare === "below" ||
    rule.compare === "above");

/** A week's value in words (never a spend amount). */
export function valueText(metric: Metric, v: number, lang: Lang): string {
  return metric === "rate" ? pct(v / 10000, lang) : num(v, lang);
}

/** A change on the week before, as signed percent text. */
export function changeText(cur: number, prev: number, lang: Lang): string {
  const c = Math.round(((cur - prev) * 1000) / prev) / 10;
  return `${c > 0 ? "+" : c < 0 ? "−" : ""}${num(Math.abs(c), lang)}%`;
}

const asValue = (metric: Metric, v: number, lang: Lang): ExplainValue =>
  metric === "spend" ? money(BigInt(Math.round(v)) as Fils)
    : metric === "rate" ? text(valueText(metric, v, lang))
      : count(v, num(v, lang));

/** The working behind one crossing: the week's rows, its value, the week
 * before, the rule and the comparison. Spend stays money, so Hide amounts
 * masks it. */
export function explainAlert(rule: Rule, f: Fired,
  rows: { web: readonly WebRow[]; soc: readonly SocRow[] },
  w: { lang: Lang; source: string }): Explanation {
  const { lang } = w;
  const inWeek = <R extends { date: string }>(xs: readonly R[]): number =>
    xs.filter((r) => weekStart(r.date) === f.weekStart).length;
  const n = rule.data === "website" ? inWeek(rows.web) : inWeek(rows.soc);
  const metricName = say(lang, `al.m.${rule.metric}` as WordKey);
  const watch = watchText(rule, lang);
  const value = asValue(rule.metric, f.value, lang);
  const prev = f.compared === null ? null
    : asValue(rule.metric, f.compared, lang);
  const thr: ExplainValue = thresholdIsMoney(rule)
    ? money(BigInt(rule.threshold) as Fils)
    : text(rule.compare === "fallsByPct" || rule.compare === "risesByPct"
      ? `${num(rule.threshold, lang)}%` : thresholdText(rule, lang) ?? "");
  const from = say(lang, "x.fromRowsOf", { n: num(n, lang),
    source: w.source, what: metricName });
  const ruleFrom = say(lang, "al.x.fromRule");
  const showChange = f.compared !== null && f.compared > 0;
  return { id: `ins-alert-${rule.seq}-${f.weekStart}`,
    title: say(lang, "al.why"), subject: seedNameIn(rule.name, lang),
    summary: rule.metric === "spend"
      ? say(lang, "al.x.sumM", { watch, week: f.weekStart })
      : say(lang, "al.x.sum", { watch, week: f.weekStart,
        value: valueText(rule.metric, f.value, lang) }),
    result: { label: metricName, value },
    inputs: [
      { label: say(lang, "al.x.in.rows"), value: count(n, num(n, lang)),
        from },
      { label: say(lang, "al.x.in.value"), value, from },
      ...(prev === null ? [] : [{ label: say(lang, "al.x.in.prev"),
        value: prev, from }]),
      { label: say(lang, "al.x.in.thr"), value: thr, from: ruleFrom }],
    rules: [{ text: say(lang, `al.x.r.${rule.compare}` as WordKey),
      status: "convention", statusLabel: null,
      citation: say(lang, "x.cite", { product: PRODUCT_NAME[lang] }) }],
    steps: [
      { text: say(lang, "al.x.step.week", { week: f.weekStart,
        n: num(n, lang) }), value },
      ...(prev === null ? [] : [{ text: say(lang, "al.x.step.prev"),
        value: prev }]),
      ...(showChange && f.compared !== null ? [{
        text: say(lang, "al.x.step.change"),
        value: text(changeText(f.value, f.compared, lang)) }] : []),
      { text: say(lang, "al.x.step.cmp", { watch }),
        value: text(say(lang, "al.x.crossed")) }],
    notComputed: [say(lang, "x.not.people")],
    scope: say(lang, "x.scope") };
}
