import { SEED_BY, SEED_ON } from "./seed-const";
import type { DataKind } from "./model";
import { can } from "./seats";

/**
 * Alert rules (the log): a rule watches one weekly figure of the website
 * or social data and, when it crosses, puts one row in the in-app inbox
 * of the seats named. The log is only ever added to: add, edit, toggle,
 * delete. A refused step returns the state as it was, so it writes no
 * audit line. Nothing here reads, sends or schedules anything.
 */
export type Seat = "hr" | "gm" | "manager";
export const SEATS: readonly Seat[] = ["hr", "gm", "manager"];

export const WEB_METRICS = ["visits", "unique", "applications"] as const;
export const SOC_METRICS = ["reach", "engagements", "rate", "posts",
  "followers", "spend"] as const;
export type Metric = (typeof WEB_METRICS)[number] |
  (typeof SOC_METRICS)[number];
export const COMPARES = ["below", "above", "fallsByPct", "risesByPct"] as
  const;
export type Compare = (typeof COMPARES)[number];

export const MAX_RULES = 20;
export const MAX_NAME = 60;

/** The metrics a kind of data can be watched by. */
export const METRICS_OF = (data: DataKind): readonly Metric[] =>
  data === "website" ? WEB_METRICS : SOC_METRICS;

/** What a rule is, apart from who saved it. */
export interface RuleFields {
  name: string;
  data: DataKind;
  metric: Metric;
  compare: Compare;
  /** A whole number. Counts; for `rate` basis points of a percent (200
   * is 2 percent); for the two ByPct modes a whole percent; for `spend`
   * whole fils. */
  threshold: number;
  window: "week";
  notify: Seat[];
}

export type RuleDraft =
  | (RuleFields & { kind: "add" })
  | (RuleFields & { kind: "edit"; rule: number })
  | { kind: "toggle"; rule: number; enabled: boolean }
  | { kind: "delete"; rule: number };

export type RuleEvent = RuleDraft & { seq: number; by: string; on: string };

export interface Rule extends RuleFields {
  seq: number;
  enabled: boolean;
  by: string;
  on: string;
}

export interface RulesSlice { insRules: RuleEvent[]; insRulesNext: number }
/** Two example rules, set up for the demo (the inbox only). */
export const RULES_INITIAL: RulesSlice = {
  insRules: [
    { kind: "add", name: "Website visits fall by 20 percent on the week",
      data: "website", metric: "visits", compare: "fallsByPct",
      threshold: 20, window: "week", notify: ["hr", "gm"], seq: 1,
      by: SEED_BY, on: SEED_ON },
    { kind: "add", name: "Social engagement rate below 1 percent",
      data: "social", metric: "rate", compare: "below", threshold: 100,
      window: "week", notify: ["hr", "gm"], seq: 2, by: SEED_BY,
      on: SEED_ON },
    /** Crossed once, in the week of 28 September; not in the last
     * complete week, so the inbox gains no row. */
    { kind: "add", name: "Applications fall by 25 percent on the week",
      data: "website", metric: "applications", compare: "fallsByPct",
      threshold: 25, window: "week", notify: ["hr", "gm"], seq: 3,
      by: SEED_BY, on: SEED_ON }],
  insRulesNext: 4 };

/** Who is acting: the signed-in seat, as seats.ts reads it. */
export type Actor = Parameters<typeof can>[0];

/** Why a step is refused: a stable code, never a sentence. */
export type Why =
  | "INS_RULE_SEAT" | "INS_RULE_NAME_EMPTY" | "INS_RULE_NAME_LONG"
  | "INS_RULE_METRIC" | "INS_RULE_COMPARE" | "INS_RULE_WINDOW"
  | "INS_RULE_THRESHOLD" | "INS_RULE_NOTIFY_EMPTY"
  | "INS_RULE_NOTIFY_SEAT" | "INS_RULE_MAX" | "INS_RULE_SPEND"
  | "INS_RULE_UNKNOWN" | "INS_RULE_SAME";

export const WHYS: readonly Why[] = ["INS_RULE_SEAT",
  "INS_RULE_NAME_EMPTY", "INS_RULE_NAME_LONG", "INS_RULE_METRIC",
  "INS_RULE_COMPARE", "INS_RULE_WINDOW", "INS_RULE_THRESHOLD",
  "INS_RULE_NOTIFY_EMPTY", "INS_RULE_NOTIFY_SEAT", "INS_RULE_MAX",
  "INS_RULE_SPEND", "INS_RULE_UNKNOWN", "INS_RULE_SAME"];

/** The rules in force: added, edited, switched, not deleted. */
export function rulesOf(log: readonly RuleEvent[]): Rule[] {
  const out = new Map<number, Rule>();
  for (const e of log) {
    if (e.kind === "add") {
      out.set(e.seq, { seq: e.seq, name: e.name, data: e.data,
        metric: e.metric, compare: e.compare, threshold: e.threshold,
        window: e.window, notify: e.notify, enabled: true, by: e.by,
        on: e.on });
      continue;
    }
    const cur = out.get(e.rule);
    if (cur === undefined) continue;
    if (e.kind === "delete") out.delete(e.rule);
    else if (e.kind === "toggle") {
      out.set(e.rule, { ...cur, enabled: e.enabled, by: e.by, on: e.on });
    } else {
      out.set(e.rule, { ...cur, name: e.name, data: e.data,
        metric: e.metric, compare: e.compare, threshold: e.threshold,
        window: e.window, notify: e.notify, by: e.by, on: e.on });
    }
  }
  return [...out.values()].sort((a, b) => a.seq - b.seq);
}

/** The allowed whole-number range of a threshold. */
export function thresholdRange(metric: Metric, compare: Compare)
  : [number, number] {
  if (compare === "fallsByPct") return [1, 100];
  if (compare === "risesByPct") return [1, 1000];
  if (metric === "rate") return [0, 10000];
  if (metric === "spend") return [0, 1_000_000_000_000];
  return [0, 1_000_000_000];
}

function fieldsWhy(e: RuleFields, actor: Actor): Why | null {
  const name = e.name.trim();
  if (name === "") return "INS_RULE_NAME_EMPTY";
  if (name.length > MAX_NAME) return "INS_RULE_NAME_LONG";
  if (e.data !== "website" && e.data !== "social") return "INS_RULE_METRIC";
  if (!METRICS_OF(e.data).includes(e.metric)) return "INS_RULE_METRIC";
  if (!COMPARES.includes(e.compare)) return "INS_RULE_COMPARE";
  if (e.window !== "week") return "INS_RULE_WINDOW";
  const [lo, hi] = thresholdRange(e.metric, e.compare);
  if (!Number.isSafeInteger(e.threshold) || e.threshold < lo ||
    e.threshold > hi) return "INS_RULE_THRESHOLD";
  if (e.notify.length === 0) return "INS_RULE_NOTIFY_EMPTY";
  if (e.notify.some((x) => !SEATS.includes(x)) ||
    new Set(e.notify).size !== e.notify.length) {
    return "INS_RULE_NOTIFY_SEAT";
  }
  if (e.metric === "spend" && !can(actor, "spend")) return "INS_RULE_SPEND";
  return null;
}

export function whyNot(log: readonly RuleEvent[], e: RuleDraft,
  actor: Actor): Why | null {
  if (!can(actor, "alerts") || actor.readOnly) return "INS_RULE_SEAT";
  const live = rulesOf(log);
  if (e.kind === "add") {
    const f = fieldsWhy(e, actor);
    if (f !== null) return f;
    return live.length >= MAX_RULES ? "INS_RULE_MAX" : null;
  }
  const cur = live.find((r) => r.seq === e.rule);
  if (cur === undefined) return "INS_RULE_UNKNOWN";
  if (cur.metric === "spend" && !can(actor, "spend")) {
    return "INS_RULE_SPEND";
  }
  if (e.kind === "toggle") return cur.enabled === e.enabled
    ? "INS_RULE_SAME" : null;
  if (e.kind === "edit") return fieldsWhy(e, actor);
  return null;
}

export type RulesAction = { type: "insights-rules";
  event: RuleDraft & { by: string; on: string } };

export const RULES_ACTIONS = ["insights-rules"] as const;

const clean = <D extends RuleDraft>(e: D): D => e.kind === "add" ||
  e.kind === "edit" ? { ...e, name: e.name.trim(),
    notify: SEATS.filter((x) => e.notify.includes(x)) } : e;

export function reduceRules<S extends RulesSlice & Actor>(s: S,
  a: RulesAction): S {
  if (whyNot(s.insRules, a.event, s) !== null) return s;
  return { ...s, insRules: [...s.insRules,
    { ...clean(a.event), seq: s.insRulesNext } as RuleEvent],
  insRulesNext: s.insRulesNext + 1 };
}
