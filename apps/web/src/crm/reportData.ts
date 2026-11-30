import type { CrmTemplate } from "../api/contract";
import {
  activityStats,
  addMonths,
  cycleDays,
  daysBetween,
  forecast,
  forecastRows,
  leadsFunnel,
  percentBp,
  renewalStatus,
  winRate,
} from "@payroll/engine/crm";
import { fils } from "@payroll/engine";
import { count, money } from "../components/explain/types";
import type { Explanation } from "../components/explain/types";
import type { Cell } from "../lib/csv";
import type { World } from "./model";
import type { Say } from "./words";

/**
 * The five CRM reports as pure rows. The screen (Reports.tsx) and the
 * PDF (reportPdf.ts) are both built from what these return, so the file
 * is always the page. Every sum comes from @payroll/engine/crm; nothing
 * here recomputes a forecast or a rate. Amounts are whole fils.
 */

export const REPORT_IDS = ["pipeline", "forecast", "win-rate", "activity",
  "renewals"] as const;
export type ReportId = (typeof REPORT_IDS)[number];

/** Days without activity after which an open opportunity is stale. */
export const STALE_DAYS = 30;

/** What the builders need from the language, so they stay pure. */
export interface Lx {
  say: Say;
  label(x: { en: string; ar: string }): string;
  who(id: string | null): string;
  day(iso: string | null): string;
  month(ym: string): string;
  /** Basis points as a percentage with one decimal: 6250 -> "62.5%". */
  pct(bp: number): string;
}

export interface RepCol { label: string; end?: boolean; money?: boolean }

/** A further table under the main one (the PDF carries it too). */
export interface RepSection {
  title: string;
  columns: RepCol[];
  rows: Cell[][];
  total?: Cell[];
  /** Where each row opens (screen only). */
  hrefs?: (string | undefined)[];
  /** Said when there are no rows. */
  empty?: string;
}

export interface RepData {
  id: ReportId;
  period: string;
  columns: RepCol[];
  rows: Cell[][];
  total?: Cell[];
  figure?: { label: string; value: Cell };
  /** Small facts under the figure: label and value. */
  facts: [string, Cell][];
  sections: RepSection[];
}

export interface RepFilters { from?: string; to?: string }

const cash = (n: number): Cell => ({ fils: fils(BigInt(n)) });
const stagesOf = (t: CrmTemplate) => t.stages.map((s) =>
  ({ id: s.id, probability: s.probability, kind: s.kind }));
const kindOf = (t: CrmTemplate, id: string) =>
  t.stages.find((s) => s.id === id)?.kind;

/** Opportunities whose stage is in the template: the only ones counted. */
function known(w: World, t: CrmTemplate) {
  return w.opps.filter((o) => kindOf(t, o.stage) !== undefined);
}
const sorted = <T extends { id: string }>(xs: T[]): T[] =>
  [...xs].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));

/** The inside of a closed-date filter, ends included. */
function within(day: string | null, f: RepFilters): boolean {
  if (f.from === undefined && f.to === undefined) return true;
  if (day === null) return false;
  return (f.from === undefined || day >= f.from) &&
    (f.to === undefined || day <= f.to);
}

/* ----------------------------- pipeline ----------------------------- */

/** The last day anything happened on an opportunity. */
export function lastActivity(w: World, oppId: string, since: string)
  : string {
  const days = [since,
    ...w.events.filter((e) => e.recordKind === "opportunity" &&
      e.recordId === oppId).map((e) => e.on),
    ...w.activities.filter((a) => a.recordKind === "opportunity" &&
      a.recordId === oppId).flatMap((a) => a.doneOn === null
      ? [a.on] : [a.on, a.doneOn])];
  return days.reduce((m, d) => d > m ? d : m);
}

export function staleOpps(w: World, t: CrmTemplate, today: string,
  days = STALE_DAYS) {
  return known(w, t).filter((o) => kindOf(t, o.stage) === "open")
    .map((o) => {
      const last = lastActivity(w, o.id, o.on);
      return { opp: o, last, quiet: daysBetween(last, today) };
    })
    .filter((x) => x.quiet >= days)
    .sort((a, b) => b.quiet - a.quiet || a.opp.id.localeCompare(b.opp.id,
      "en", { numeric: true }));
}

function stageRows(w: World, t: CrmTemplate, lx: Lx) {
  const f = forecast(known(w, t).map((o) => ({ id: o.id, stage: o.stage,
    value: o.value })), stagesOf(t));
  const rows: Cell[][] = t.stages.filter((s) => s.kind === "open")
    .map((s) => {
      const b = f.byStage.find((x) => x.stage === s.id);
      return [lx.label(s.label), b?.count ?? 0, cash(b?.value ?? 0),
        `${s.probability}%`, cash(b?.weighted ?? 0)];
    });
  return { f, rows };
}

export function pipelineReport(w: World, t: CrmTemplate, today: string,
  lx: Lx): RepData {
  const { say } = lx;
  const { f, rows } = stageRows(w, t, lx);
  const stale = staleOpps(w, t, today);
  return {
    id: "pipeline",
    period: say("rep.asOf", { day: lx.day(today) }),
    columns: [{ label: say("rep.col.stage") },
      { label: say("rep.col.count"), end: true },
      { label: say("rep.col.value"), end: true, money: true },
      { label: say("rep.col.prob"), end: true },
      { label: say("rep.col.weighted"), end: true, money: true }],
    rows,
    total: [say("rep.total"), f.openCount, cash(f.openValue), "",
      cash(f.weighted)],
    figure: { label: say("rep.col.value"), value: cash(f.openValue) },
    facts: [[say("rep.col.won"), f.wonCount],
      [say("rep.col.lost"), f.lostCount]],
    sections: [{
      title: say("rep.sec.stale", { n: STALE_DAYS }),
      columns: [{ label: say("rep.col.opp") },
        { label: say("rep.col.owner") }, { label: say("rep.col.stage") },
        { label: say("rep.col.last") },
        { label: say("rep.col.quiet"), end: true },
        { label: say("rep.col.value"), end: true, money: true }],
      rows: stale.map((x) => [x.opp.name, lx.who(x.opp.owner),
        stageName(t, x.opp.stage, lx), lx.day(x.last), x.quiet,
        cash(x.opp.value)]),
      hrefs: stale.map((x) => `#/crm/opportunities/${x.opp.id}`),
      empty: say("rep.sec.stale0"),
    }],
  };
}

function stageName(t: CrmTemplate, id: string, lx: Lx): string {
  const s = t.stages.find((x) => x.id === id);
  return s === undefined ? id : lx.label(s.label);
}

/* ----------------------------- forecast ----------------------------- */

/** Each open opportunity: value x chance = weighted (the drawer). */
export function weightedRows(w: World, t: CrmTemplate) {
  const opps = known(w, t);
  const byId = new Map(opps.map((o) => [o.id, o]));
  return forecastRows(opps.map((o) => ({ id: o.id, stage: o.stage,
    value: o.value })), stagesOf(t))
    .filter((r) => kindOf(t, r.stage) === "open")
    .map((r) => ({ ...r, name: byId.get(r.id)?.name ?? r.id }));
}

/** The next six months as `YYYY-MM`, starting with this one. */
export function nextMonths(today: string, n = 6): string[] {
  const first = `${today.slice(0, 7)}-01`;
  return Array.from({ length: n }, (_, i) =>
    addMonths(first, i).slice(0, 7));
}

export function forecastReport(w: World, t: CrmTemplate, today: string,
  lx: Lx): RepData {
  const { say } = lx;
  const { f, rows } = stageRows(w, t, lx);
  const per = weightedRows(w, t);
  const wOf = new Map(per.map((r) => [r.id, r.weighted]));
  const open = known(w, t).filter((o) => kindOf(t, o.stage) === "open");
  const months = nextMonths(today);
  const first = `${months[0]}`;
  const last = `${months[months.length - 1]}`;
  const bucket = (o: { closeBy: string }): string => {
    const m = o.closeBy.slice(0, 7);
    return m < first ? "past" : m > last ? "beyond" : m;
  };
  const keys = ["past", ...months, "beyond"];
  const sect = keys.map((k): [string, number, number, number] => {
    const xs = open.filter((o) => bucket(o) === k);
    return [k, xs.length, xs.reduce((n, o) => n + o.value, 0),
      xs.reduce((n, o) => n + (wOf.get(o.id) ?? 0), 0)];
  }).filter(([k, c]) => c > 0 || (k !== "past" && k !== "beyond"));
  const name = (k: string): string => k === "past" ? say("rep.bk.earlier")
    : k === "beyond" ? say("rep.bk.beyond") : lx.month(k);
  return {
    id: "forecast",
    period: say("rep.asOf", { day: lx.day(today) }),
    columns: [{ label: say("rep.col.stage") },
      { label: say("rep.col.count"), end: true },
      { label: say("rep.col.value"), end: true, money: true },
      { label: say("rep.col.prob"), end: true },
      { label: say("rep.col.weighted"), end: true, money: true }],
    rows,
    total: [say("rep.total"), f.openCount, cash(f.openValue), "",
      cash(f.weighted)],
    figure: { label: say("rep.fig.weighted"), value: cash(f.weighted) },
    facts: [],
    sections: [{
      title: say("rep.sec.months"),
      columns: [{ label: say("rep.col.month") },
        { label: say("rep.col.count"), end: true },
        { label: say("rep.col.value"), end: true, money: true },
        { label: say("rep.col.weighted"), end: true, money: true }],
      rows: sect.map(([k, c, v, x]) => [name(k), c, cash(v), cash(x)]),
      total: [say("rep.total"), f.openCount, cash(f.openValue),
        cash(f.weighted)],
    }],
  };
}

/** The weighted figure's working: each line adds up to the total. */
export function weightedExplanation(w: World, t: CrmTemplate, lx: Lx)
  : Explanation {
  const { say } = lx;
  const rows = weightedRows(w, t);
  const total = rows.reduce((n, r) => n + r.weighted, 0);
  return {
    id: "crm:weighted",
    title: say("rep.ex.weighted.title"),
    subject: say("rep.ex.weighted.subject"),
    summary: say("rep.ex.weighted.summary"),
    result: { label: say("rep.fig.weighted"),
      value: money(fils(BigInt(total))) },
    inputs: [{ label: say("rep.ex.weighted.subject"),
      value: count(rows.length, say("rep.ex.unit", { n: rows.length })),
      from: say("rep.ex.weighted.from", { name: lx.label(t.name) }) }],
    rules: [{ text: say("rep.ex.weighted.rule"), status: "convention",
      statusLabel: say("rep.ex.weighted.conv"),
      citation: say("rep.ex.cite") }],
    steps: [...rows.map((r) => ({
      text: say("rep.ex.weighted.step",
        { name: r.name, p: r.probability }),
      value: money(fils(BigInt(r.weighted))), op: "add" as const })),
    { text: say("rep.fig.weighted"),
      value: money(fils(BigInt(total))), op: "total" as const }],
    notComputed: [say("rep.ex.weighted.not")],
    scope: say("rep.ex.scope"),
  };
}

/* ----------------------------- win rate ----------------------------- */

export function winFacts(w: World, t: CrmTemplate, f: RepFilters) {
  const stages = t.stages.map((s) => ({ id: s.id, kind: s.kind }));
  const opps = known(w, t);
  return winRate(opps.map((o) => ({ stage: o.stage,
    closedOn: o.closedOn })), stages, f.from, f.to);
}

function rangeWords(lx: Lx, f: RepFilters): string {
  const { say } = lx;
  if (f.from !== undefined && f.to !== undefined) {
    return say("rep.period.range", { from: lx.day(f.from),
      to: lx.day(f.to) });
  }
  if (f.from !== undefined) {
    return say("rep.period.since", { from: lx.day(f.from) });
  }
  return f.to === undefined ? say("rep.period.all")
    : say("rep.period.until", { to: lx.day(f.to) });
}

export function winRateReport(w: World, t: CrmTemplate, today: string,
  lx: Lx, f: RepFilters = {}): RepData {
  const { say } = lx;
  const stages = t.stages.map((s) => ({ id: s.id, kind: s.kind }));
  const opps = known(w, t);
  const all = winFacts(w, t, f);
  const rateCell = (bp: number | null): Cell =>
    bp === null ? "" : lx.pct(bp);
  const owners = [...new Set(opps.map((o) => o.owner))]
    .sort((a, b) => lx.who(a).localeCompare(lx.who(b), "en") ||
      a.localeCompare(b));
  const rows: Cell[][] = owners.map((p) => {
    const r = winRate(opps.filter((o) => o.owner === p).map((o) =>
      ({ stage: o.stage, closedOn: o.closedOn })), stages, f.from, f.to);
    return [lx.who(p), r.won, r.lost, r.open, rateCell(r.rateBp)];
  });
  const cycle = cycleDays(opps.filter((o) => within(o.closedOn, f))
    .map((o) => ({ on: o.on, closedOn: o.closedOn, stage: o.stage })),
  stages);
  const lostIn = opps.filter((o) => kindOf(t, o.stage) === "lost" &&
    within(o.closedOn, f));
  const reasons = [...t.lostReasons.map((r) => ({ id: r.id,
    name: lx.label(r.label) })),
  ...[...new Set(lostIn.map((o) => o.lostReason))]
    .filter((id) => !t.lostReasons.some((r) => r.id === id))
    .sort().map((id) => ({ id, name: id === "" ? say("rep.none") : id }))];
  const lostRows = reasons.map((r) => ({ name: r.name,
    n: lostIn.filter((o) => o.lostReason === r.id).length }))
    .filter((r) => r.n > 0);
  return {
    id: "win-rate",
    period: rangeWords(lx, f),
    columns: [{ label: say("rep.col.owner") },
      { label: say("rep.col.won"), end: true },
      { label: say("rep.col.lost"), end: true },
      { label: say("rep.col.open"), end: true },
      { label: say("rep.col.rate"), end: true }],
    rows,
    total: [say("rep.total"), all.won, all.lost, all.open,
      rateCell(all.rateBp)],
    figure: { label: say("rep.fig.rate"),
      value: all.rateBp === null ? say("rep.fig.rateNone")
        : lx.pct(all.rateBp) },
    facts: [[say("rep.fig.cycle"), cycle === null ? "" : cycle]],
    sections: [{
      title: say("rep.sec.lost"),
      columns: [{ label: say("rep.col.reason") },
        { label: say("rep.col.count"), end: true },
        { label: say("rep.col.share"), end: true }],
      rows: lostRows.map((r) => [r.name, r.n,
        lx.pct(percentBp(r.n, lostIn.length) ?? 0)]),
      total: [say("rep.total"), lostIn.length, ""],
      empty: say("rep.empty"),
    }],
  };
}

/** The rate's working: won plus lost is closed, rate is won/closed. */
export function rateExplanation(w: World, t: CrmTemplate, lx: Lx,
  f: RepFilters = {}): Explanation | undefined {
  const { say } = lx;
  const r = winFacts(w, t, f);
  if (r.rateBp === null) return undefined;
  const n = (x: number) => count(x, say("rep.ex.unit", { n: x }));
  return {
    id: "crm:win-rate",
    title: say("rep.ex.rate.title"),
    subject: say("rep.ex.rate.subject"),
    summary: say("rep.ex.rate.summary"),
    result: { label: say("rep.fig.rate"),
      value: { kind: "text", text: lx.pct(r.rateBp) } },
    inputs: [{ label: say("rep.ex.rate.closed"), value: n(r.closed),
      from: say("rep.ex.rate.from") }],
    rules: [{ text: say("rep.ex.rate.rule"), status: "convention",
      statusLabel: null, citation: say("rep.ex.cite") }],
    steps: [
      { text: say("rep.ex.rate.step.won"), value: n(r.won), op: "add" },
      { text: say("rep.ex.rate.step.lost"), value: n(r.lost),
        op: "add" },
      { text: say("rep.ex.rate.step.closed"), value: n(r.closed),
        op: "total" }],
    notComputed: [say("rep.ex.rate.not")],
    scope: say("rep.ex.scope"),
  };
}

/* ------------------------------ activity ----------------------------- */

const KINDS = ["call", "meeting", "task", "note"] as const;
const LEAD_STATES = ["new", "working", "qualified", "disqualified",
  "converted"] as const;

export function activityReport(w: World, t: CrmTemplate, today: string,
  lx: Lx): RepData {
  const { say } = lx;
  const stats = (xs: World["activities"]) => activityStats(
    xs.map((a) => ({ owner: a.owner, kind: a.kind, due: a.due,
      doneOn: a.doneOn })), today);
  const row = (label: string, xs: World["activities"]): Cell[] => {
    const s = stats(xs);
    return [label, ...KINDS.map((k) => s.byKind[k] ?? 0), s.done, s.open,
      s.overdue];
  };
  const owners = [...new Set(w.activities.map((a) => a.owner))]
    .sort((a, b) => lx.who(a).localeCompare(lx.who(b), "en") ||
      a.localeCompare(b));
  const funnel = leadsFunnel(w.leads.map((l) => ({ state: l.state,
    source: l.source })));
  const sources = [...t.leadSources.map((s) => ({ id: s.id,
    name: lx.label(s.label) })),
  ...Object.keys(funnel.bySource).filter((id) =>
    !t.leadSources.some((s) => s.id === id)).sort()
    .map((id) => ({ id, name: id }))];
  const small = (title: string, head: string, rows: [string, number][])
    : RepSection => ({
    title, columns: [{ label: head },
      { label: say("rep.col.leads"), end: true }],
    rows: rows.map(([a, b]) => [a, b]),
    total: [say("rep.total"), funnel.total],
  });
  const total = row(say("rep.total"), w.activities);
  return {
    id: "activity",
    period: say("rep.asOf", { day: lx.day(today) }),
    columns: [{ label: say("rep.col.owner") },
      { label: say("rep.col.calls"), end: true },
      { label: say("rep.col.meetings"), end: true },
      { label: say("rep.col.tasks"), end: true },
      { label: say("rep.col.notes"), end: true },
      { label: say("rep.col.done"), end: true },
      { label: say("rep.col.open"), end: true },
      { label: say("rep.col.overdue"), end: true }],
    rows: owners.map((p) => row(lx.who(p),
      w.activities.filter((a) => a.owner === p))),
    total,
    figure: { label: say("rep.fig.activities"), value: w.activities.length },
    facts: [],
    sections: [
      small(say("rep.sec.funnelState"), say("rep.col.state"),
        LEAD_STATES.map((s) => [say(`rep.ls.${s}`),
          funnel.byState[s] ?? 0])),
      small(say("rep.sec.funnelSource"), say("rep.col.source"),
        sources.map((s) => [s.name, funnel.bySource[s.id] ?? 0])),
    ],
  };
}

/* ----------------------------- renewals ------------------------------ */

export type RenewalBucket = "overdue" | "d30" | "d60" | "d90" | "later";
const BUCKETS: RenewalBucket[] = ["overdue", "d30", "d60", "d90", "later"];

export function renewalBucket(dueOn: string, today: string)
  : RenewalBucket {
  const d = daysBetween(today, dueOn);
  return d < 0 ? "overdue" : d <= 30 ? "d30" : d <= 60 ? "d60"
    : d <= 90 ? "d90" : "later";
}

export function renewalsReport(w: World, t: CrmTemplate, today: string,
  lx: Lx): RepData {
  const { say } = lx;
  const open = w.renewals.filter((r) => r.state === "open")
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn) ||
      a.id.localeCompare(b.id, "en", { numeric: true }));
  const oppOf = (id: string) => w.opps.find((o) => o.id === id);
  const valueOf = (id: string): number => oppOf(id)?.value ?? 0;
  const rows: Cell[][] = BUCKETS.map((b) => {
    const xs = open.filter((r) => renewalBucket(r.dueOn, today) === b);
    return [say(`rep.bk.${b}`), xs.length,
      cash(xs.reduce((n, r) => n + valueOf(r.oppId), 0))];
  });
  const status = (r: (typeof open)[number]) =>
    say(`rep.st.${renewalStatus(r, today)}`);
  return {
    id: "renewals",
    period: say("rep.asOf", { day: lx.day(today) }),
    columns: [{ label: say("rep.col.window") },
      { label: say("rep.col.count"), end: true },
      { label: say("rep.col.value"), end: true, money: true }],
    rows,
    total: [say("rep.total"), open.length,
      cash(open.reduce((n, r) => n + valueOf(r.oppId), 0))],
    figure: { label: say("rep.fig.renewals"), value: open.length },
    facts: [],
    sections: [{
      title: say("rep.col.renewal"),
      columns: [{ label: say("rep.col.renewal") },
        { label: say("rep.col.owner") }, { label: say("rep.col.due") },
        { label: say("rep.col.value"), end: true, money: true },
        { label: say("rep.col.status") }],
      rows: open.map((r) => [oppOf(r.oppId)?.name ?? r.oppId,
        lx.who(r.owner), lx.day(r.dueOn), cash(valueOf(r.oppId)),
        status(r)]),
      hrefs: open.map(() => "#/crm/renewals"),
      empty: say("rep.empty"),
    }],
  };
}

/** One call for any id, so the screen and the file share the switch. */
export function buildReport(id: ReportId, w: World, t: CrmTemplate,
  today: string, lx: Lx, f: RepFilters = {}): RepData {
  switch (id) {
    case "pipeline": return pipelineReport(w, t, today, lx);
    case "forecast": return forecastReport(w, t, today, lx);
    case "win-rate": return winRateReport(w, t, today, lx, f);
    case "activity": return activityReport(w, t, today, lx);
    case "renewals": return renewalsReport(w, t, today, lx);
  }
}
