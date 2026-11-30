import { addDays, toDayNumber } from "@payroll/engine";
import type { AbsenceKind } from "./state";

/**
 * The Bradford factor of one person: S x S x D, where S is the number
 * of spells of absence and D the total days absent, over a rolling 52
 * weeks that ends on the demo's own "today". A pure function: it reads
 * no clock, no state and no pay. A spell is one run of absence; two
 * records with no working day between them (a weekend) are one spell.
 * Days are working days (Monday to Friday of the demo company), each
 * counted once. The score is a flag for a conversation, never a pay
 * effect. Engineering reading of a common HR method, not legal advice.
 */
export const BRADFORD_WEEKS = 52;

/** The kinds that count: unplanned absence. Planned leave never does. */
export const BRADFORD_KINDS: readonly AbsenceKind[] = ["sick",
  "unauthorised"];

export interface BradfordItem {
  start: string;
  end: string;
  kind: AbsenceKind;
}

export interface Spell {
  start: string;
  end: string;
  /** Working days in the spell, inside the window. */
  days: number;
  kinds: AbsenceKind[];
}

export interface BradfordResult {
  /** First and last day of the window, both counted. */
  from: string;
  to: string;
  spells: Spell[];
  s: number;
  d: number;
  score: number;
}

const dow = (iso: string): number => (((toDayNumber(iso) + 4) % 7) + 7) % 7;
const working = (iso: string): boolean => dow(iso) !== 0 && dow(iso) !== 6;

/** The first day of a window of `weeks` weeks that ends on `asOf`. */
export const windowStart = (asOf: string, weeks = BRADFORD_WEEKS): string =>
  addDays(asOf, 1 - weeks * 7);

/** Working days from `a` to `b`, both counted; none when b < a. */
function workingDates(a: string, b: string): string[] {
  const out: string[] = [];
  for (let d = a; d <= b; d = addDays(d, 1)) if (working(d)) out.push(d);
  return out;
}

/** True when no working day lies strictly between the two dates. */
const touching = (end: string, next: string): boolean =>
  workingDates(addDays(end, 1), addDays(next, -1)).length === 0;

/** The spells of the items that fall in the window, oldest first. */
export function spellsOf(items: readonly BradfordItem[], from: string,
  to: string): Spell[] {
  const clipped = items.filter((i) => BRADFORD_KINDS.includes(i.kind) &&
    i.end >= i.start).map((i) => ({ kind: i.kind,
    start: i.start < from ? from : i.start,
    end: i.end > to ? to : i.end }))
    .filter((i) => i.end >= i.start &&
      workingDates(i.start, i.end).length > 0)
    .sort((a, b) => a.start.localeCompare(b.start) ||
      a.end.localeCompare(b.end));
  const runs: { start: string; end: string; kinds: Set<AbsenceKind> }[] = [];
  for (const i of clipped) {
    const last = runs.at(-1);
    if (last !== undefined && (i.start <= last.end ||
      touching(last.end, i.start))) {
      if (i.end > last.end) last.end = i.end;
      last.kinds.add(i.kind);
    } else runs.push({ start: i.start, end: i.end,
      kinds: new Set([i.kind]) });
  }
  const seen = new Set<string>();
  return runs.map((r) => {
    const mine = workingDates(r.start, r.end).filter((d) => !seen.has(d));
    mine.forEach((d) => seen.add(d));
    return { start: r.start, end: r.end, days: mine.length,
      kinds: BRADFORD_KINDS.filter((k) => r.kinds.has(k)) };
  });
}

export function bradford(items: readonly BradfordItem[], asOf: string,
  weeks = BRADFORD_WEEKS): BradfordResult {
  const from = windowStart(asOf, weeks);
  const spells = spellsOf(items, from, asOf);
  const s = spells.length;
  const d = spells.reduce((n, x) => n + x.days, 0);
  return { from, to: asOf, spells, s, d, score: s * s * d };
}

/** A trigger band: the score from which it applies, and its place. */
export const DEFAULT_BANDS: readonly number[] = [51, 125, 201, 401];

/** Bands as saved: whole numbers above zero, rising, at most six. */
export function cleanBands(bands: readonly number[] | undefined):
  number[] {
  const ok = (bands ?? []).filter((n) => Number.isInteger(n) && n > 0);
  const out = [...new Set(ok)].sort((a, b) => a - b).slice(0, 6);
  return out.length === 0 ? [...DEFAULT_BANDS] : out;
}

/** The band a score is in: 0 for none, else 1 for the lowest, up. */
export function bandOf(score: number, bands: readonly number[]): number {
  return bands.filter((b) => score >= b).length;
}
