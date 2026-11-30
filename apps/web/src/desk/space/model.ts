import { fils, type Fils } from "@payroll/engine";
import type { Person } from "../../demo/data/people-types";
import type { Localized } from "../../demo/data/types";
import { isOffice, type DeskCtx, type Viewer } from "../ctx";
import { entriesOf } from "../log";
import { IDEA } from "./id";
import { SAMPLE_BUFFER, TEAM_PATTERNS, ZONES } from "./seed";

export { IDEA };

/** HR and the General manager, on a seat that is not read-only. The
 * page can show a desk cost, so IT and read-only seats never open it. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export const DAYS = [0, 1, 2, 3, 4] as const;
export const SMALL_TEAM = 3;
export const SMALL = "small";
/** Fridays in a month the declared work-from-home days are out of. */
export const FRIDAYS = 4;

export type Source = "declared" | "entered" | "sample" | "assumed";

export interface TeamRow {
  key: string;
  dept: string;
  site: string;
  name: Localized;
  headcount: number;
  source: Source;
  /** People in the office, in hundredths, Monday to Friday. */
  units: number[];
  /** Desks needed: the units rounded up to a whole desk. */
  need: number[];
}

export interface ZoneRow { id: string; site: string; name: Localized;
  desks: number; source: "entered" | "sample" }

export interface SiteRow {
  site: string;
  desks: number;
  headcount: number;
  units: number[];
  need: number[];
  peak: number;
  peakDay: number;
  /** Average desks needed over the five days, in tenths. */
  avgTenths: number;
  /** Per cent of desk-days idle (0 when there are none). */
  idlePct: number;
  proposed: number;
  saving: number;
  /** People per desk at the proposal, in tenths. */
  shareTenths: number;
  over: boolean;
}

export interface Totals {
  desks: number;
  headcount: number;
  need: number[];
  peak: number;
  peakDay: number;
  avgTenths: number;
  idlePct: number;
  proposed: number;
  saving: number;
  shareTenths: number;
}

export interface Picture {
  zones: ZoneRow[];
  teams: TeamRow[];
  sites: SiteRow[];
  company: Totals;
  bufferPct: number;
  bufferSource: "entered" | "sample";
  /** Monthly cost of one desk, or null until the company enters it. */
  deskCost: Fils | null;
  /** The monthly saving at the proposal, or null without a desk cost. */
  costSaving: Fils | null;
  booked: { taskId: string } | null;
}

const ceilDiv = (a: number, b: number): number => Math.ceil(a / b);
const siteOf = (c: DeskCtx, id: string): string =>
  c.person(id)?.branch.en ?? "";

export function zonesOf(c: DeskCtx): ZoneRow[] {
  const set = new Map(entriesOf(c.s, IDEA, "zone-set")
    .map((e) => [e.ref, Number(e.data["desks"])] as const));
  return ZONES.map((z): ZoneRow => ({ id: z.id, site: z.site, name: z.name,
    desks: set.get(z.id) ?? z.desks,
    source: set.has(z.id) ? "entered" : "sample" }));
}

/** The latest pattern entered for a team, or null. */
function patternOf(c: DeskCtx, dept: string): number[] | null {
  const e = entriesOf(c.s, IDEA, "pattern-set").filter((x) =>
    x.ref === dept).at(-1);
  return e === undefined ? null
    : DAYS.map((d) => Number(e.data[`d${String(d)}`]));
}

/**
 * Each team's office days. In order: the app's own work-from-home
 * declarations (the allowed days in a month, read as a share of the
 * Fridays), else a pattern the company entered, else the sample the
 * company set, else every day in the office (flagged "assumed").
 */
function teamsOf(c: DeskCtx): TeamRow[] {
  const wfh = new Map(c.d.files.clock.wfh().map((r) =>
    [r.employeeId, r.allowed] as const));
  const groups = new Map<string, Person[]>();
  for (const p of c.staff) {
    const k = `${p.branch.en}|${p.departmentId}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  return [...groups.entries()].map(([key, people]): TeamRow => {
    const first = people[0]!;
    const dept = first.departmentId;
    const declared = people.some((p) => wfh.has(p.id));
    const entered = patternOf(c, dept);
    const sample = TEAM_PATTERNS[dept];
    const n = people.length;
    const source: Source = declared ? "declared" : entered !== null
      ? "entered" : sample !== undefined ? "sample" : "assumed";
    const pct = entered ?? sample ?? [100, 100, 100, 100, 100];
    const units = DAYS.map((d) => declared
      ? people.reduce((t, p) => t + 25 * (d < 4 ? 4
        : FRIDAYS - Math.min(wfh.get(p.id) ?? 0, FRIDAYS)), 0)
      : n * (pct[d] ?? 100));
    return { key, dept, site: first.branch.en, name: first.department,
      headcount: n, source, units, need: units.map((u) => ceilDiv(u, 100)) };
  }).sort((a, b) => a.site.localeCompare(b.site) ||
    a.name.en.localeCompare(b.name.en));
}

const sum = (xs: readonly number[]): number => xs.reduce((a, x) => a + x, 0);

function peakOf(need: readonly number[]): { peak: number; day: number } {
  const peak = Math.max(0, ...need);
  return { peak, day: Math.max(0, need.indexOf(peak)) };
}

/** Desks the proposal keeps: the peak plus the spare share, never more
 * than the desks there are. */
export const proposedOf = (peak: number, desks: number, pct: number)
  : number => Math.min(desks, ceilDiv(peak * (100 + pct), 100));

const idleOf = (desks: number, units: readonly number[]): number =>
  desks === 0 ? 0 : Math.max(0, Math.round(100 *
    (desks * 500 - sum(units)) / (desks * 500)));

const shareOf = (people: number, desks: number): number =>
  desks === 0 ? 0 : Math.round(people * 10 / desks);

export function picture(c: DeskCtx): Picture {
  const zones = zonesOf(c);
  const teams = teamsOf(c);
  const buf = entriesOf(c.s, IDEA, "buffer-set").at(-1);
  const bufferPct = buf === undefined ? SAMPLE_BUFFER : Number(buf.data["pct"]);
  const cost = entriesOf(c.s, IDEA, "cost-set").at(-1);
  const sites = [...new Set(teams.map((t) => t.site))].sort()
    .map((site): SiteRow => {
      const mine = teams.filter((t) => t.site === site);
      const desks = sum(zones.filter((z) => z.site === site)
        .map((z) => z.desks));
      const units = DAYS.map((d) => sum(mine.map((t) => t.units[d]!)));
      const need = units.map((u) => ceilDiv(u, 100));
      const { peak, day } = peakOf(need);
      const proposed = proposedOf(peak, desks, bufferPct);
      const headcount = sum(mine.map((t) => t.headcount));
      return { site, desks, headcount, units, need, peak, peakDay: day,
        avgTenths: Math.round(sum(units) / 50), idlePct: idleOf(desks, units),
        proposed, saving: desks - proposed,
        shareTenths: shareOf(headcount, proposed), over: peak > desks };
    });
  const need = DAYS.map((d) => sum(sites.map((x) => x.need[d]!)));
  const { peak, day } = peakOf(need);
  const desks = sum(sites.map((x) => x.desks));
  const headcount = sum(sites.map((x) => x.headcount));
  const proposed = sum(sites.map((x) => x.proposed));
  const units = DAYS.map((d) => sum(sites.map((x) => x.units[d]!)));
  const company: Totals = { desks, headcount, need, peak, peakDay: day,
    avgTenths: Math.round(sum(units) / 50), idlePct: idleOf(desks, units),
    proposed, saving: desks - proposed,
    shareTenths: shareOf(headcount, proposed) };
  const deskCost = cost === undefined ? null
    : fils(BigInt(Number(cost.data["fils"])));
  const book = entriesOf(c.s, IDEA, "space-book").at(-1);
  return { zones, teams, sites, company, bufferPct,
    bufferSource: buf === undefined ? "sample" : "entered", deskCost,
    costSaving: deskCost === null ? null
      : fils(BigInt(company.saving) * BigInt(deskCost)),
    booked: book === undefined ? null
      : { taskId: String(book.data["taskId"]) } };
}

/** Teams as shown: those under three people are added together, so no
 * one's attendance can be read from a team's line. */
export function shownTeams(p: Picture): TeamRow[] {
  const big = p.teams.filter((t) => t.headcount >= SMALL_TEAM);
  const small = p.teams.filter((t) => t.headcount < SMALL_TEAM);
  if (small.length === 0) return big;
  const units = DAYS.map((d) => sum(small.map((t) => t.units[d]!)));
  return [...big, { key: SMALL, dept: SMALL, site: "",
    name: { en: "Smaller teams", ar: "الفرق الأصغر" },
    headcount: sum(small.map((t) => t.headcount)), source: "declared",
    units, need: units.map((u) => ceilDiv(u, 100)) }];
}

/** Teams whose days the company may enter (no declaration covers them). */
export const enterable = (p: Picture): { dept: string; name: Localized }[] =>
  [...new Map(p.teams.filter((t) => t.source !== "declared")
    .map((t) => [t.dept, { dept: t.dept, name: t.name }] as const))
    .values()];

/** One line of an explain drawer (amounts drawn masked). */
export interface Line {
  key: string;
  vars?: Record<string, string | number>;
  fils?: Record<string, Fils>;
}

export type FigureId = "desks" | "peak" | "avg" | "idle" | "saving" | "cost";

const two = (units: number): string => (units / 100).toFixed(2);
const one = (tenths: number): string => (tenths / 10).toFixed(1);

export function whyOf(f: FigureId, p: Picture, lang: "en" | "ar",
  dayName: (d: number) => string): Line[] {
  const co = p.company;
  const dayLines = (): Line[] => DAYS.map((d): Line => ({ key: "x.day",
    vars: { day: dayName(d), list: p.sites.map((x) => `${x.site} ${
      String(x.need[d])}`).join(" + "), n: co.need[d]! } }));
  switch (f) {
    case "desks": return [{ key: "x.desks.rule" },
      ...p.zones.map((z): Line => ({ key: "x.desks.line", vars: {
        zone: z.name[lang], site: z.site, n: z.desks } })),
      { key: "x.desks.total", vars: { n: co.desks } }];
    case "peak": return [{ key: "x.peak.rule" },
      ...p.sites.flatMap((x) => DAYS.map((d): Line => ({ key: "x.peak.site",
        vars: { site: x.site, day: dayName(d),
          list: p.teams.filter((t) => t.site === x.site).map((t) =>
            `${t.name[lang]} ${two(t.units[d]!)}`).join(" + "),
          units: two(x.units[d]!), n: x.need[d]! } }))),
      ...dayLines(),
      { key: "x.peak.total", vars: { n: co.peak,
        day: dayName(co.peakDay) } }];
    case "avg": return [{ key: "x.avg.rule" },
      { key: "x.avg.total", vars: { sum: DAYS.map((d) => two(sum(
        p.sites.map((x) => x.units[d]!)))).join(" + "),
      n: one(co.avgTenths) } }];
    case "idle": return [{ key: "x.idle.rule" },
      { key: "x.idle.total", vars: { desks: co.desks,
        used: one(co.avgTenths), n: co.idlePct } }];
    case "saving": return [{ key: "x.save.rule", vars: {
      pct: p.bufferPct } },
    ...p.sites.map((x): Line => ({ key: "x.save.site", vars: {
      site: x.site, desks: x.desks, peak: x.peak, pct: p.bufferPct,
      keep: x.proposed, n: x.saving } })),
    { key: "x.save.total", vars: { sum: p.sites.map((x) => x.saving)
      .join(" + "), n: co.saving } },
    { key: "x.save.basis", vars: { pct: p.bufferPct } }];
    case "cost": return p.deskCost === null || p.costSaving === null
      ? [{ key: "x.cost.none" }]
      : [{ key: "x.cost.rule" },
        { key: "x.cost.line", vars: { n: co.saving },
          fils: { each: p.deskCost, total: p.costSaving } }];
  }
}
