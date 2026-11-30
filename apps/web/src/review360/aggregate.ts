import {
  COMPETENCIES,
  POOLED,
  type Answer,
  type Competency,
  type RaterGroup,
  type SubjectView,
} from "./model";

/**
 * The anonymous aggregate, pure. The rules, in one place:
 *  - a pooled group (peers, direct reports, others) shows on its own
 *    only when at least `min` of its raters have answered; below that
 *    it is not shown and its comments are withheld;
 *  - the manager's feedback is always named;
 *  - the overall figure pools only the groups that are shown, so a
 *    hidden group cannot be worked out by taking one figure from
 *    another;
 *  - comments come out in alphabetical order, never in the order they
 *    were sent, so a line cannot be tied to a sender by its place.
 */
export interface Means {
  by: Record<Competency, number | null>;
  /** The mean of the five competency means. */
  all: number | null;
}

export interface GroupResult {
  group: RaterGroup;
  /** Raters chosen for the group, and how many have answered. */
  chosen: number;
  answered: number;
  shown: boolean;
  means: Means | null;
  comments: string[];
}

export interface NamedResult {
  raterId: string;
  answer: Answer;
  means: Means;
}

export interface Aggregate {
  min: number;
  manager: NamedResult | null;
  /** The manager is asked for and has not answered yet. */
  managerWaiting: boolean;
  groups: GroupResult[];
  overall: Means | null;
  /** Raters whose answers make up the overall figure. */
  overallRaters: number;
}

const round1 = (n: number): number => Math.round(n * 10) / 10;

function mean(xs: readonly number[]): number | null {
  return xs.length === 0 ? null
    : round1(xs.reduce((a, b) => a + b, 0) / xs.length);
}

export function meansOf(answers: readonly Answer[]): Means {
  const by = Object.fromEntries(COMPETENCIES.map((c) => [c,
    mean(answers.flatMap((a) => a.scores[c] === undefined ? []
      : [a.scores[c] as number]))])) as Record<Competency, number | null>;
  const parts = COMPETENCIES.flatMap((c) => by[c] === null ? []
    : [by[c] as number]);
  return { by, all: mean(parts) };
}

const commentsOf = (answers: readonly Answer[]): string[] =>
  answers.flatMap((a) => Object.values(a.comments).map((x) => x.trim())
    .filter((x) => x !== "")).sort((a, b) => a.localeCompare(b));

export function aggregate(v: SubjectView, min: number): Aggregate {
  const groupOf = (id: string): RaterGroup | undefined =>
    v.raters.find((r) => r.raterId === id && r.confirmed)?.group;
  const answered = v.answers.filter((a) => groupOf(a.raterId) !== undefined
    || a.raterId === v.managerId);
  const mgr = answered.find((a) => a.raterId === v.managerId);
  const groups = POOLED.map((g): GroupResult => {
    const chosen = v.raters.filter((r) => r.confirmed && r.group === g);
    const got = answered.filter((a) => groupOf(a.raterId) === g);
    const shown = got.length >= min;
    return { group: g, chosen: chosen.length, answered: got.length, shown,
      means: shown ? meansOf(got) : null,
      comments: shown ? commentsOf(got) : [] };
  });
  const pool = groups.filter((g) => g.shown).flatMap((g) => answered
    .filter((a) => groupOf(a.raterId) === g.group));
  return { min,
    manager: mgr === undefined || v.managerId === null ? null
      : { raterId: v.managerId, answer: mgr, means: meansOf([mgr]) },
    managerWaiting: v.managerId !== null && mgr === undefined, groups,
    overall: pool.length === 0 ? null : meansOf(pool),
    overallRaters: pool.length };
}
