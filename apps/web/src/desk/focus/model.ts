import { fils, type Fils } from "@payroll/engine";
import type { Localized } from "../../demo/data/types";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { entriesOf, lastEntry } from "../log";
import { IDEA } from "./id";
import type { CalendarEvent, CalendarPort } from "./port";
import { SAMPLE_RATES, SEED_BLOCKS, type FocusBlock } from "./seed";

export { IDEA };

/** Everyone but IT and the read-only seat: each person sets their own
 * focus blocks; the cost belongs to the office seats (`seesCost`). */
export const mayOpen = (v: Viewer): boolean =>
  !v.readOnly && v.role !== "it";

/** Meeting cost is derived from pay bands: HR and the GM only. */
export const seesCost = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/** A team table (never a person list): managers, HR and the GM. */
export const seesTeams = (v: Viewer): boolean => v.role !== "employee";

export const WINDOW_DAYS = 14;
/** A team of fewer people than this is shown inside "Smaller teams". */
export const SMALL_TEAM = 3;
export const DAY_START = "06:00";
export const DAY_END = "20:00";
export const SMALL = "small";

/** `HH:MM` as minutes after midnight, or null when malformed. */
export function minutesOf(t: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t);
  return m === null ? null : Number(m[1]) * 60 + Number(m[2]);
}

/** 0 Monday to 6 Sunday, from an ISO day (no clock). */
export const weekdayOf = (iso: string): number =>
  (Math.floor(Date.UTC(Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86400000)
    + 3) % 7;

/** Why a focus block is refused, or null. */
export function whyNotBlock(day: number, from: string, to: string)
  : "day" | "time" | "order" | null {
  const a = minutesOf(from);
  const b = minutesOf(to);
  if (!Number.isInteger(day) || day < 0 || day > 4) return "day";
  if (a === null || b === null) return "time";
  if (a < minutesOf(DAY_START)! || b > minutesOf(DAY_END)!) return "time";
  return a < b ? null : "order";
}

/** Whole fils from "123.45" (no floats); null when it is not an amount. */
export function filsFromText(text: string): bigint | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (m === null) return null;
  return BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0") || "0");
}

/** The people the viewer's picture covers: all, their team, or self. */
export function scopeOf(c: DeskCtx): Set<string> {
  const v = c.viewer;
  if (isOffice(v)) return new Set(c.staff.map((p) => p.id));
  if (v.role === "manager") return new Set([...v.reports, v.me]);
  return new Set([v.me]);
}

/** The focus blocks now in force: the sample ones and the ones people
 * set, less the ones taken off. */
export function blocksOf(c: DeskCtx): FocusBlock[] {
  const added = entriesOf(c.s, IDEA, "focus-add").map((e): FocusBlock => ({
    id: `L${String(e.seq)}`, personId: e.ref, day: Number(e.data["day"]),
    from: String(e.data["from"]), to: String(e.data["to"]) }));
  const dropped = new Set(entriesOf(c.s, IDEA, "focus-drop")
    .map((e) => e.ref));
  return [...SEED_BLOCKS, ...added].filter((b) => !dropped.has(b.id));
}

export interface Rate { grade: number; perHour: Fils;
  source: "entered" | "sample" }

/** The grade-band hourly rate table the company holds. */
export function ratesOf(c: DeskCtx): Rate[] {
  const set = new Map<number, Rate>(Object.entries(SAMPLE_RATES)
    .map(([g, n]): [number, Rate] => [Number(g), { grade: Number(g),
      perHour: fils(BigInt(n)), source: "sample" }]));
  for (const e of entriesOf(c.s, IDEA, "rate-set")) {
    const grade = Number(e.ref.slice(6));
    set.set(grade, { grade, perHour: fils(BigInt(Number(e.data["fils"]))),
      source: "entered" });
  }
  return [...set.values()].sort((a, b) => a.grade - b.grade);
}

export interface EventCost {
  event: CalendarEvent;
  minutes: number;
  /** The attendees' hourly rates added up. */
  sumRate: Fils;
  cost: Fils;
  /** Attendees whose grade has no rate (left out of the cost). */
  unrated: number;
  rated: number;
}

export const durationOf = (e: CalendarEvent): number =>
  (minutesOf(e.end) ?? 0) - (minutesOf(e.start) ?? 0);

/** duration x the attendees' grade-band hourly rates, to the nearest
 * fils. An estimate: it is not anyone's pay. */
export function costOf(c: DeskCtx, e: CalendarEvent,
  rates: readonly Rate[]): EventCost {
  let sum = 0n;
  let rated = 0;
  for (const id of e.attendeeIds) {
    const r = rates.find((x) => x.grade === c.person(id)?.grade);
    if (r === undefined) continue;
    sum += BigInt(r.perHour);
    rated += 1;
  }
  const minutes = durationOf(e);
  return { event: e, minutes, sumRate: fils(sum), rated,
    unrated: e.attendeeIds.length - rated,
    cost: fils((sum * BigInt(minutes) + 30n) / 60n) };
}

export interface Cut { personId: string; minutes: number }

/** Minutes of the event inside the person's focus blocks that day. */
function cutOf(e: CalendarEvent, blocks: readonly FocusBlock[],
  personId: string): number {
  const a = minutesOf(e.start) ?? 0;
  const b = minutesOf(e.end) ?? 0;
  const day = weekdayOf(e.date);
  const spans = blocks.filter((x) => x.personId === personId &&
    x.day === day).map((x) => [Math.max(a, minutesOf(x.from) ?? 0),
    Math.min(b, minutesOf(x.to) ?? 0)] as const)
    .filter(([x, y]) => y > x).sort((p, q) => p[0] - q[0]);
  let total = 0;
  let end = -1;
  for (const [x, y] of spans) {
    total += Math.max(0, y - Math.max(x, end));
    end = Math.max(end, y);
  }
  return total;
}

export type ItemState = "open" | "asked" | "kept";

export interface Proposal {
  event: CalendarEvent;
  cuts: Cut[];
  minutes: number;
  /** Departments of the people cut, by id. */
  teams: string[];
  state: ItemState;
  taskId: string | null;
  /** The viewer organised it (no one to ask). */
  mine: boolean;
}

export interface TeamRow {
  key: string;
  name: Localized;
  people: number;
  held: number;
  heldMinutes: number;
  cost: Fils | null;
  cutMeetings: number;
  cutMinutes: number;
}

export interface Picture {
  from: string;
  to: string;
  events: CalendarEvent[];
  proposals: Proposal[];
  costs: EventCost[];
  totalCost: Fils | null;
  unrated: number;
  rates: Rate[];
  teams: TeamRow[];
}

const SMALL_NAME: Localized = { en: "Smaller teams", ar: "الفرق الأصغر" };

/**
 * The next fourteen days of the company calendar against the focus
 * blocks of the people in the viewer's picture. The port's data comes
 * in as an argument, so another adapter gives the same arithmetic.
 */
export function picture(c: DeskCtx, port: CalendarPort): Picture {
  const from = c.asOf;
  const to = addDaysIso(from, WINDOW_DAYS - 1);
  const scope = scopeOf(c);
  const blocks = blocksOf(c);
  const rates = ratesOf(c);
  const events = port.events(from, to).filter((e) =>
    e.attendeeIds.some((id) => scope.has(id)));
  const proposals = events.flatMap((e): Proposal[] => {
    const cuts = e.attendeeIds.filter((id) => scope.has(id))
      .map((id) => ({ personId: id, minutes: cutOf(e, blocks, id) }))
      .filter((x) => x.minutes > 0);
    if (cuts.length === 0) return [];
    const ask = lastEntry(c.s, IDEA, "focus-ask", e.ref);
    const kept = lastEntry(c.s, IDEA, "focus-keep", e.ref);
    return [{ event: e, cuts, minutes: cuts.reduce((n, x) =>
      n + x.minutes, 0), teams: [...new Set(cuts.map((x) =>
      c.person(x.personId)?.departmentId ?? "?"))].sort(),
    state: ask !== null ? "asked" : kept !== null ? "kept" : "open",
    taskId: ask === null ? null : String(ask.data["taskId"]),
    mine: e.organiserId === c.viewer.me }];
  });
  const costs = seesCost(c.viewer)
    ? events.map((e) => costOf(c, e, rates)) : [];
  const totalCost = costs.length === 0 || costs.every((x) => x.rated === 0)
    ? null : fils(costs.reduce((n, x) => n + BigInt(x.cost), 0n));
  return { from, to, events, proposals, costs, totalCost,
    rates: seesCost(c.viewer) ? rates : [],
    unrated: costs.reduce((n, x) => n + x.unrated, 0),
    teams: seesTeams(c.viewer) ? teamRows(c, scope, events, proposals,
      costs) : [] };
}

function teamRows(c: DeskCtx, scope: ReadonlySet<string>,
  events: readonly CalendarEvent[], proposals: readonly Proposal[],
  costs: readonly EventCost[]): TeamRow[] {
  const size = new Map<string, number>();
  for (const id of scope) {
    const k = c.person(id)?.departmentId ?? "?";
    size.set(k, (size.get(k) ?? 0) + 1);
  }
  const keyOf = (id: string): string => {
    const k = c.person(id)?.departmentId ?? "?";
    return (size.get(k) ?? 0) < SMALL_TEAM ? SMALL : k;
  };
  const rows = new Map<string, TeamRow>();
  const row = (id: string): TeamRow => {
    const k = keyOf(id);
    let r = rows.get(k);
    if (r === undefined) {
      const name = k === SMALL ? SMALL_NAME
        : c.person(id)?.department ?? { en: k, ar: k };
      const people = k === SMALL ? [...size.values()]
        .filter((n) => n < SMALL_TEAM).reduce((a, n) => a + n, 0)
        : size.get(k) ?? 0;
      r = { key: k, name, people, held: 0, heldMinutes: 0,
        cost: costs.length === 0 ? null : fils(0n), cutMeetings: 0,
        cutMinutes: 0 };
      rows.set(k, r);
    }
    return r;
  };
  for (const e of events) {
    if (!scope.has(e.organiserId)) continue;
    const r = row(e.organiserId);
    r.held += 1;
    r.heldMinutes += durationOf(e);
    const k = costs.find((x) => x.event.ref === e.ref);
    if (k !== undefined && r.cost !== null) {
      r.cost = fils(BigInt(r.cost) + BigInt(k.cost));
    }
  }
  for (const p of proposals) {
    const seen = new Set<string>();
    for (const x of p.cuts) {
      const r = row(x.personId);
      r.cutMinutes += x.minutes;
      if (!seen.has(r.key)) { r.cutMeetings += 1; seen.add(r.key); }
    }
  }
  return [...rows.values()].sort((a, b) =>
    (a.key === SMALL ? 1 : 0) - (b.key === SMALL ? 1 : 0) ||
    a.name.en.localeCompare(b.name.en));
}

/** One line of an explain drawer: a words key, its placeholders, and
 * the amounts among them (drawn masked when amounts are hidden). */
export interface Line {
  key: string;
  vars?: Record<string, string | number>;
  fils?: Record<string, Fils>;
}

export type FigureId = "events" | "cuts" | "minutes" | "cost";

/** The arithmetic behind a figure, line by line. */
export function whyOf(f: FigureId, p: Picture,
  day: (iso: string) => string): Line[] {
  const at = (e: CalendarEvent): Record<string, string | number> =>
    ({ date: day(e.date), start: e.start, end: e.end });
  switch (f) {
    case "events": return [
      { key: "x.events.rule", vars: { days: WINDOW_DAYS,
        from: day(p.from), to: day(p.to) } },
      ...p.events.map((e): Line => ({ key: "x.events.line",
        vars: { ...at(e), n: e.attendeeIds.length } })),
      { key: "x.events.total", vars: { n: p.events.length } }];
    case "cuts": return [
      { key: "x.cuts.rule" },
      ...p.proposals.map((x): Line => ({ key: "x.cuts.line",
        vars: { ...at(x.event), n: x.cuts.length, min: x.minutes } })),
      { key: "x.cuts.total", vars: { n: p.proposals.length } }];
    case "minutes": return [
      { key: "x.min.rule" },
      ...p.proposals.map((x): Line => ({ key: "x.min.line",
        vars: { ...at(x.event), min: x.minutes } })),
      { key: "x.min.total", vars: { sum: p.proposals.map((x) =>
        x.minutes).join(" + ") || "0", min: p.proposals.reduce((n, x) =>
        n + x.minutes, 0) } }];
    case "cost": return [
      { key: "x.cost.rule" },
      ...p.rates.map((r): Line => ({ key: r.source === "entered"
        ? "x.cost.rateSet" : "x.cost.rateSample", vars: { g: r.grade },
      fils: { rate: r.perHour } })),
      ...p.costs.map((k): Line => ({ key: "x.cost.line",
        vars: { ...at(k.event), n: k.rated, min: k.minutes },
        fils: { rates: k.sumRate, cost: k.cost } })),
      ...(p.unrated > 0 ? [{ key: "x.cost.unrated",
        vars: { n: p.unrated } }] : []),
      p.totalCost === null ? { key: "x.cost.none" }
        : { key: "x.cost.total", vars: { n: p.costs.length },
          fils: { cost: p.totalCost } },
      { key: "x.cost.basis" }];
  }
}
