import { daysBetween } from "./dates";
import type { Enrol, LearnView } from "./model";
import type { Cert, Course, Path } from "./types";

/**
 * Counting and filtering over the learning view, pure. Every screen and
 * every file (PDF, CSV) takes its figures from here, so they agree, and
 * every figure's explanation (explain.ts) reads the same rows.
 */
export type Health = "valid" | "expiring" | "expired" | "review" |
  "overdue" | "open";

/** The days before a lapse that count as "expiring". */
export const WINDOWS = [30, 60, 90] as const;
export type Window = (typeof WINDOWS)[number];

/** The day a completion lapses, counting a later certificate too. */
export function validUntil(v: LearnView, e: Enrol): string | null {
  if (e.state !== "completed") return null;
  const days = [e.expiresOn, ...v.certs.filter((c) =>
    c.personId === e.personId && c.courseId === e.courseId)
    .map((c) => c.expiresOn)].filter((x): x is string => x !== null);
  return days.length === 0 || e.expiresOn === null ? null
    : days.sort().at(-1) ?? null;
}

export function healthOf(v: LearnView, e: Enrol): Health {
  if (e.state === "review") return "review";
  if (e.state === "completed") {
    const u = validUntil(v, e);
    if (u === null) return "valid";
    const d = daysBetween(v.asOf, u);
    return d < 0 ? "expired" : d <= 90 ? "expiring" : "valid";
  }
  return e.dueOn !== null && e.dueOn < v.asOf ? "overdue" : "open";
}

export interface Tally {
  total: number;
  /** Completed and still in date (the expiring ones are in it). */
  valid: number;
  expiring: number;
  expired: number;
  review: number;
  overdue: number;
  open: number;
  /** Whole percent of enrolments that are valid. */
  rate: number;
}

export function tallyOf(v: LearnView, rows: readonly Enrol[]): Tally {
  const n = (h: Health): number => rows.filter((e) =>
    healthOf(v, e) === h).length;
  const expiring = n("expiring");
  const valid = n("valid") + expiring;
  return { total: rows.length, valid, expiring, expired: n("expired"),
    review: n("review"), overdue: n("overdue"), open: n("open"),
    rate: rows.length === 0 ? 0 : Math.round(100 * valid / rows.length) };
}

export const rowsFor = (v: LearnView, ids: ReadonlySet<string>): Enrol[] =>
  v.enrols.filter((e) => ids.has(e.personId));

export interface Group<K> { key: K; label: string; rows: Enrol[];
  tally: Tally }

export function byCourse(v: LearnView, rows: readonly Enrol[])
  : Group<Course>[] {
  return v.courses.map((c) => {
    const mine = rows.filter((e) => e.courseId === c.id);
    return { key: c, label: c.id, rows: mine, tally: tallyOf(v, mine) };
  }).filter((g) => g.rows.length > 0);
}

export function byDepartment(v: LearnView, rows: readonly Enrol[])
  : Group<string>[] {
  const names = [...new Set(v.people.map((p) => p.department.en))].sort();
  return names.map((name) => {
    const mine = rows.filter((e) =>
      v.person(e.personId)?.department.en === name);
    return { key: name, label: name, rows: mine, tally: tallyOf(v, mine) };
  }).filter((g) => g.rows.length > 0);
}

export interface Expiring {
  enrol: Enrol;
  course: Course;
  until: string;
  /** Days left (negative: lapsed that many days ago). */
  days: number;
}

/** Mandatory completions that lapse within `window` days, or already
 * have, soonest first. */
export function expiringRows(v: LearnView, rows: readonly Enrol[],
  window: number): Expiring[] {
  const out: Expiring[] = [];
  for (const e of rows) {
    const course = v.course(e.courseId);
    const until = validUntil(v, e);
    if (course === undefined || !course.mandatory || until === null) {
      continue;
    }
    const days = daysBetween(v.asOf, until);
    if (days <= window) out.push({ enrol: e, course, until, days });
  }
  return out.sort((a, b) => a.days - b.days ||
    a.enrol.id.localeCompare(b.enrol.id));
}

/** Certificates on file (of the people given) that lapse in a window. */
export function expiringCerts(v: LearnView, ids: ReadonlySet<string>,
  window: number): { cert: Cert; days: number }[] {
  return v.certs.filter((c) => ids.has(c.personId) && c.expiresOn !== null)
    .map((cert) => ({ cert, days: daysBetween(v.asOf,
      cert.expiresOn ?? v.asOf) })).filter((x) => x.days <= window)
    .sort((a, b) => a.days - b.days);
}

export const overdueRows = (v: LearnView, rows: readonly Enrol[])
  : Enrol[] => rows.filter((e) => healthOf(v, e) === "overdue")
  .sort((a, b) => (a.dueOn ?? "").localeCompare(b.dueOn ?? ""));

export const reviewRows = (v: LearnView, rows: readonly Enrol[])
  : Enrol[] => rows.filter((e) => e.state === "review")
  .sort((a, b) => (a.claim?.on ?? "").localeCompare(b.claim?.on ?? ""));

export interface PathProgress {
  path: Path;
  done: number;
  total: number;
  /** The courses (ids) in date, in path order. */
  inDate: string[];
  /** The first course not yet in date, or null when all are. */
  next: string | null;
  started: boolean;
}

/** How far a person is along a path: courses in date, out of all. */
export function pathProgress(v: LearnView, personId: string, path: Path)
  : PathProgress {
  const state = path.courseIds.map((id) => {
    const e = v.enrol(personId, id);
    const h = e === undefined ? null : healthOf(v, e);
    return { id, ok: h === "valid" || h === "expiring", has: e !== undefined };
  });
  return { path, done: state.filter((x) => x.ok).length,
    inDate: state.filter((x) => x.ok).map((x) => x.id),
    total: state.length, next: state.find((x) => !x.ok)?.id ?? null,
    started: state.some((x) => x.has) };
}

/** People in scope with at least one course of the path assigned. */
export function onPath(v: LearnView, ids: ReadonlySet<string>, path: Path)
  : (PathProgress & { personId: string })[] {
  return v.people.filter((p) => ids.has(p.id))
    .map((p) => ({ ...pathProgress(v, p.id, path), personId: p.id }))
    .filter((x) => x.started);
}

/** The enrolments of one person, open ones first. */
export function mineOf(v: LearnView, personId: string): Enrol[] {
  const order: Record<Health, number> = { overdue: 0, expired: 1, open: 2,
    review: 3, expiring: 4, valid: 5 };
  return v.enrols.filter((e) => e.personId === personId).sort((a, b) =>
    order[healthOf(v, a)] - order[healthOf(v, b)] ||
    a.courseId.localeCompare(b.courseId));
}
