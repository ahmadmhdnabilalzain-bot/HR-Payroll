import {
  count,
  type Explanation,
  type ExplainRule,
  type ExplainStep,
} from "../components/explain/types";
import type { HoursAgainstPlan, Progress, WeekCap } from "./calc";
import { fitOf, plannedOne, weeksSpan } from "./calc";
import type { Say } from "./words";
import type { Assignment } from "./types";

/**
 * The working behind each figure of the projects module, in the
 * reader's language. Counts are minutes or whole numbers (the panel
 * checks that the steps add up to the result); there is no money here.
 */
export interface ExCtx {
  say: Say;
  /** Hours text for minutes ("12.5 h"), in the reader's language. */
  hrs(minutes: number): string;
  /** The hours as a plain number ("12.5"), for words that add "h". */
  num(minutes: number): string;
}

const mins = (c: ExCtx, n: number) => count(n, c.hrs(n));

const RULE = (c: ExCtx, key: Parameters<Say>[0]): ExplainRule => ({
  text: c.say(key), status: "convention", statusLabel: null,
  citation: c.say("x.working") });

/** One person's week: capacity, then planned hours. */
export function weekExplain(c: ExCtx, p: { personId: string; name: string;
  date: string; cap: WeekCap; waiting: number;
  loads: readonly { project: string; minutes: number }[];
  skipped: boolean }): Explanation {
  const load = p.loads.reduce((n, l) => n + l.minutes, 0);
  const fit = fitOf(load, p.cap.capacity);
  const vars = { load: c.num(load), cap: c.num(p.cap.capacity),
    diff: c.num(Math.abs(p.cap.capacity - load)) };
  const summary = c.say(fit === "over" ? "x.cap.over" : fit === "fit"
    ? "x.cap.fit" : fit === "under" ? "x.cap.under" : "x.cap.away", vars);
  const steps: ExplainStep[] = [
    { text: c.say("x.cap.sched"), value: mins(c, p.cap.scheduled),
      op: "add" },
    { text: c.say("x.cap.leave"), value: mins(c, p.cap.leave),
      op: "less" },
    { text: c.say("x.cap.capacity"), value: mins(c, p.cap.capacity),
      op: "total" },
    ...p.loads.map((l): ExplainStep => ({ text: l.project,
      value: mins(c, l.minutes), op: "add" })),
    { text: c.say("x.cap.planned"), value: mins(c, load), op: "total" },
  ];
  const notComputed: string[] = [];
  if (p.waiting > 0) notComputed.push(c.say("x.cap.waiting",
    { n: p.waiting }));
  if (p.skipped) notComputed.push(c.say("x.cap.skipped"));
  return { id: `prj:week:${p.personId}:${p.date}`,
    title: c.say("x.cap.title"),
    subject: c.say("x.cap.subject", { name: p.name, date: p.date }),
    summary, scope: c.say("x.scope"),
    result: { label: c.say("x.cap.result"), value: mins(c, load) },
    inputs: [
      { label: c.say("x.cap.sched"), value: mins(c, p.cap.scheduled),
        from: c.say("x.cap.fromRoster") },
      { label: c.say("x.cap.leave"), value: mins(c, p.cap.leave),
        from: c.say("x.cap.fromLeave") }],
    rules: [RULE(c, "x.cap.rule")], steps, notComputed };
}

/** Tasks done over tasks set. */
export function progressExplain(c: ExCtx, p: { id: string; project: string;
  progress: Progress }): Explanation {
  const g = p.progress;
  return { id: `prj:progress:${p.id}`, title: c.say("x.prog.title"),
    subject: p.project, summary: c.say("x.prog.summary"),
    scope: c.say("x.scope"),
    result: { label: c.say("x.prog.result"),
      value: count(g.pct, `${g.pct}%`) },
    inputs: [
      { label: c.say("x.prog.done"), value: count(g.done, String(g.done)),
        from: c.say("x.prog.from") },
      { label: c.say("x.prog.total"),
        value: count(g.total, String(g.total)),
        from: c.say("x.prog.from") }],
    rules: [RULE(c, "x.prog.rule")],
    steps: [{ text: c.say("x.prog.step"),
      value: count(g.pct, `${g.pct}%`) }],
    notComputed: g.total === 0 ? [c.say("x.prog.none")] : [] };
}

/** Hours used, person by person, against the plan. */
export function hoursExplain(c: ExCtx, p: { id: string; project: string;
  perPerson: readonly { name: string; minutes: number }[];
  plan: HoursAgainstPlan }): Explanation {
  const used = p.perPerson.reduce((n, x) => n + x.minutes, 0);
  const steps: ExplainStep[] = [...p.perPerson.map((x): ExplainStep => ({
    text: c.say("x.hrs.person", { name: x.name }),
    value: mins(c, x.minutes), op: "add" })),
  { text: c.say("x.hrs.total"), value: mins(c, used), op: "total" }];
  return { id: `prj:hours:${p.id}`, title: c.say("x.hrs.title"),
    subject: p.project, summary: c.say("x.hrs.summary"),
    scope: c.say("x.scope"),
    result: { label: c.say("x.hrs.result"), value: mins(c, used) },
    inputs: [
      { label: c.say("x.hrs.planned"), value: mins(c, p.plan.planned),
        from: c.say("x.hrs.fromPlan") },
      { label: c.say("x.hrs.toDate"), value: mins(c, p.plan.toDate),
        from: c.say("x.hrs.fromPlan") }],
    rules: [RULE(c, "x.hrs.rule")], steps,
    notComputed: p.plan.state === "untracked"
      ? [c.say("x.hrs.untracked")] : [] };
}

/** Planned hours, person by person. */
export function plannedExplain(c: ExCtx, p: { id: string; project: string;
  list: readonly { a: Assignment; name: string }[] }): Explanation {
  const total = p.list.reduce((n, x) => n + plannedOne(x.a), 0);
  const steps: ExplainStep[] = [...p.list.map((x): ExplainStep => ({
    text: c.say("x.plan.line", { name: x.name, h: x.a.hoursPerWeek,
      weeks: weeksSpan(x.a) }),
    value: mins(c, plannedOne(x.a)), op: "add" })),
  { text: c.say("x.plan.total"), value: mins(c, total), op: "total" }];
  return { id: `prj:planned:${p.id}`, title: c.say("x.plan.title"),
    subject: p.project, summary: c.say("x.plan.summary"),
    scope: c.say("x.scope"),
    result: { label: c.say("x.plan.total"), value: mins(c, total) },
    inputs: [], rules: [RULE(c, "x.plan.rule")], steps, notComputed: [] };
}

/** Overdue tasks of one project, one line each. */
export function overdueExplain(c: ExCtx, p: { id: string; project: string;
  today: string; titles: readonly string[] }): Explanation {
  const n = p.titles.length;
  const steps: ExplainStep[] = [...p.titles.map((t): ExplainStep => ({
    text: t, value: count(1, "1"), op: "add" })),
  { text: c.say("x.od.total"), value: count(n, String(n)),
    op: "total" }];
  return { id: `prj:overdue:${p.id}`, title: c.say("x.od.title"),
    subject: p.project, summary: c.say("x.od.summary"),
    scope: c.say("x.scope"),
    result: { label: c.say("x.od.result"), value: count(n, String(n)) },
    inputs: [{ label: c.say("x.od.today"),
      value: { kind: "text", text: p.today }, from: c.say("x.od.from") }],
    rules: [RULE(c, "x.od.rule")], steps, notComputed: [] };
}

/** A total across projects or people: one count per line, added up. */
export function rollupExplain(c: ExCtx, p: { id: string; title: string;
  subject: string; summary: string; result: string;
  parts: readonly { text: string; n: number }[] }): Explanation {
  const total = p.parts.reduce((n, x) => n + x.n, 0);
  const steps: ExplainStep[] = [...p.parts.map((x): ExplainStep => ({
    text: x.text, value: count(x.n, String(x.n)), op: "add" })),
  { text: p.result, value: count(total, String(total)), op: "total" }];
  return { id: p.id, title: p.title, subject: p.subject,
    summary: p.summary, scope: c.say("x.scope"),
    result: { label: p.result, value: count(total, String(total)) },
    inputs: [], rules: [RULE(c, "x.roll.rule")], steps, notComputed: [] };
}
