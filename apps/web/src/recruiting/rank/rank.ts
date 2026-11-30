import type { RankWeights } from "../../demo/recruiting-state";
import type { CvFields, EduLevel } from "../cv/types";
import { CRITERIA, type Criterion } from "./weights";

/**
 * Ranking by the requisition's weights. Each criterion scores 0 to 100
 * by a fixed, shown rule; the total is the weighted sum (0 to 100, two
 * decimals). Whole numbers throughout (points times weight), so the
 * working adds up exactly. Ties are broken the same way every time:
 * skills points, then years points, then the earlier application, then
 * the candidate reference. It orders; it decides nothing.
 */

export const EDU_POINTS: Readonly<Record<EduLevel, number>> = {
  doctorate: 100, master: 85, bachelor: 70, diploma: 50, none: 0 };

export interface RankInput {
  id: string;
  name: string;
  appliedIso: string;
  /** null: no CV was read for this person. */
  cv: CvFields | null;
  /** Scorecard average, 0 to 5, or null when none is in. */
  interview: number | null;
}

export interface RankRow {
  input: RankInput;
  /** 0 to 100 per criterion. */
  points: Record<Criterion, number>;
  /** points times weight: 0 to 10,000 per criterion. */
  weighted: Record<Criterion, number>;
  /** The sum of `weighted`: 0 to 10,000 (100.00 points). */
  total: number;
  place: number;
  /** Another row has the same total; the tie-break placed it. */
  tied: boolean;
}

const pct = (n: number, of: number): number => of <= 0 ? 0
  : Math.min(100, Math.round((n * 100) / of));

/** The four criterion points for one candidate. */
export function pointsOf(x: RankInput, w: RankWeights,
  skillCount: number): Record<Criterion, number> {
  return {
    skills: pct(x.cv?.skills.length ?? 0, skillCount),
    years: pct(x.cv?.years ?? 0, w.targetYears),
    education: EDU_POINTS[x.cv?.education ?? "none"],
    interview: x.interview === null ? 0
      : Math.min(100, Math.round(x.interview * 20)),
  };
}

function rowOf(x: RankInput, w: RankWeights, skillCount: number)
  : Omit<RankRow, "place" | "tied"> {
  const points = pointsOf(x, w, skillCount);
  const weighted = Object.fromEntries(CRITERIA.map((c) =>
    [c, points[c] * w[c]])) as Record<Criterion, number>;
  const total = CRITERIA.reduce((n, c) => n + weighted[c], 0);
  return { input: x, points, weighted, total };
}

type Bare = Omit<RankRow, "place" | "tied">;

const cmp = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

/** The fixed order: total, skills, years, applied earlier, reference. */
export function compareRows(a: Bare, b: Bare): number {
  return b.total - a.total || b.points.skills - a.points.skills ||
    b.points.years - a.points.years ||
    cmp(a.input.appliedIso, b.input.appliedIso) ||
    cmp(a.input.id, b.input.id);
}

export function rank(inputs: readonly RankInput[], w: RankWeights,
  skillCount: number): RankRow[] {
  const rows = inputs.map((x) => rowOf(x, w, skillCount))
    .sort(compareRows);
  return rows.map((r, i) => ({ ...r, place: i + 1,
    tied: rows.some((o, j) => j !== i && o.total === r.total) }));
}

/** 7250 as "72.50". */
export const totalText = (total: number): string =>
  `${Math.floor(total / 100)}.${String(total % 100).padStart(2, "0")}`;
