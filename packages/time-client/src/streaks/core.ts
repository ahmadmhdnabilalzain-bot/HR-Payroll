/**
 * Attendance streaks and badges, pure. A day is a mark: `onTime` true
 * (on time), false (not on time), or null (not a working day, or no
 * data). Null days never break a streak and never count. Only a day
 * that was not on time breaks one. Nothing here reads a clock or pay:
 * the caller passes the marks, and the figures follow from them alone.
 */

export interface DayMark {
  /** ISO calendar date, `2026-11-30`. */
  date: string;
  onTime: boolean | null;
}

export interface StreakSummary {
  /** On-time working days in a row ending at the latest working day. */
  current: number;
  /** The longest run of on-time working days in the marks. */
  best: number;
  /** Working days in the marks (days whose mark is not null). */
  working: number;
}

const byDate = (a: DayMark, b: DayMark): number =>
  a.date < b.date ? -1 : a.date > b.date ? 1 : 0;

/** The streak figures for a list of marks (any order; sorted here). */
export function streakOf(marks: readonly DayMark[]): StreakSummary {
  let run = 0;
  let best = 0;
  let working = 0;
  for (const m of [...marks].sort(byDate)) {
    if (m.onTime === null) continue;
    working += 1;
    run = m.onTime ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { current: run, best, working };
}

/** Badges, in the order they are listed. Fixed set; never changed. */
export const BADGES = ["first-week", "ten-in-a-row", "twenty-in-a-row",
  "steady-month"] as const;
export type BadgeId = (typeof BADGES)[number];

/** The run length each streak badge needs (on-time working days). */
export const BADGE_RUN: Partial<Record<BadgeId, number>> = {
  "first-week": 5, "ten-in-a-row": 10, "twenty-in-a-row": 20,
};

/** Working days a calendar month needs before "Steady month" counts. */
export const STEADY_MIN_DAYS = 10;

/**
 * The calendar months (`2026-11`) with at least STEADY_MIN_DAYS working
 * days, every one of them on time.
 */
export function steadyMonths(marks: readonly DayMark[]): string[] {
  const months = new Map<string, { working: number; missed: number }>();
  for (const m of marks) {
    if (m.onTime === null) continue;
    const key = m.date.slice(0, 7);
    const cur = months.get(key) ?? { working: 0, missed: 0 };
    cur.working += 1;
    if (!m.onTime) cur.missed += 1;
    months.set(key, cur);
  }
  return [...months.entries()]
    .filter(([, v]) => v.working >= STEADY_MIN_DAYS && v.missed === 0)
    .map(([k]) => k)
    .sort();
}

/** The badges the marks earn now, in canonical order. */
export function badgesEarned(marks: readonly DayMark[]): BadgeId[] {
  const { best } = streakOf(marks);
  return BADGES.filter((b) => {
    if (b === "steady-month") return steadyMonths(marks).length > 0;
    return best >= (BADGE_RUN[b] ?? Infinity);
  });
}

/**
 * Badges once earned: the ones already held, plus any the marks now
 * earn. A badge is never removed, so a later change to the marks can
 * only add to `held`.
 */
export function awardBadges(held: readonly BadgeId[],
  marks: readonly DayMark[]): BadgeId[] {
  const now = badgesEarned(marks);
  return BADGES.filter((b) => held.includes(b) || now.includes(b));
}

/** One person on the team list, with the figure the list ranks by. */
export interface BoardEntry {
  id: string;
  name: string;
  current: number;
}

export interface BoardRow extends BoardEntry {
  /** Competition rank: equal streaks share a rank (1, 2, 2, 4). */
  rank: number;
}

/**
 * The team list: only people whose current streak is 1 or more, by
 * streak length, then name. Anyone without a streak today is left off;
 * the list never names someone for a day that was not on time.
 */
export function leaderboard(entries: readonly BoardEntry[]): BoardRow[] {
  const listed = entries
    .filter((e) => e.current >= 1)
    .sort((a, b) => b.current - a.current ||
      a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const rows: BoardRow[] = [];
  listed.forEach((e, i) => {
    const prev = rows[i - 1];
    const rank = prev !== undefined && prev.current === e.current
      ? prev.rank : i + 1;
    rows.push({ ...e, rank });
  });
  return rows;
}
