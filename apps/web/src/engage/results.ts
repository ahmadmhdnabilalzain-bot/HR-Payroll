import { showGroup, suppressRows } from "../intel/people/data";
import type { Answers, Question, Response } from "./types";

/**
 * Survey results, pure. The group-size rule is the one the weekly pulse
 * and the exit survey use (`suppressRows`, `showGroup`): a team with
 * fewer answers than the minimum shows nothing, and while the overall
 * figure is shown beside the teams, one more team is held back when
 * exactly one was small, so it cannot be worked out by subtraction.
 * Free-text comments are shown for the whole survey only, never by team.
 */

export interface QResult {
  qid: string;
  kind: Question["kind"];
  /** Answers to this question (a question may be skipped). */
  n: number;
  /** Rating: the mean, one decimal, and how many gave 1 to 5. */
  mean?: number;
  dist?: number[];
  /** Yes and no counts. */
  yes?: number;
  no?: number;
  /** Choice counts, by option, in the question's own order. */
  counts?: Record<string, number>;
  /** Comments, sorted; whole survey only. */
  comments?: string[];
}

export interface GroupResult {
  group: string;
  /** Answers from this team; null when held back. */
  n: number | null;
  hidden: boolean;
  why: "small" | "secondary" | null;
  results: QResult[] | null;
}

export interface SurveyResults {
  total: number;
  /** The whole survey has enough answers to show. */
  shown: boolean;
  min: number;
  overall: QResult[] | null;
  groups: GroupResult[];
}

const one = (n: number): number => Math.round(n * 10) / 10;

function tally(qn: Question, all: readonly Answers[], withText: boolean)
  : QResult {
  const vals = all.map((a) => a[qn.id]).filter((v) => v !== undefined);
  const r: QResult = { qid: qn.id, kind: qn.kind, n: vals.length };
  if (qn.kind === "rating") {
    const nums = vals.filter((v): v is number => typeof v === "number");
    r.dist = [1, 2, 3, 4, 5].map((k) => nums.filter((v) => v === k).length);
    r.mean = nums.length === 0 ? 0
      : one(nums.reduce((a, b) => a + b, 0) / nums.length);
  } else if (qn.kind === "yesno") {
    r.yes = vals.filter((v) => v === "yes").length;
    r.no = vals.filter((v) => v === "no").length;
  } else if (qn.kind === "single" || qn.kind === "multi") {
    const picked = vals.flatMap((v) => Array.isArray(v) ? v : [String(v)]);
    r.counts = Object.fromEntries(qn.options.map((o) =>
      [o, picked.filter((p) => p === o).length]));
  } else if (withText) {
    r.comments = vals.map(String).filter((t) => t.trim() !== "").sort();
  }
  return r;
}

const tallyAll = (qs: readonly Question[], rs: readonly Response[],
  withText: boolean): QResult[] =>
  qs.map((x) => tally(x, rs.map((r) => r.answers), withText));

export function resultsOf(qs: readonly Question[],
  rs: readonly Response[], min: number): SurveyResults {
  const shown = showGroup(rs.length, min);
  const keys = [...new Set(rs.map((r) => r.group))].sort();
  const rows = suppressRows(keys.map((k) => ({ key: k,
    n: rs.filter((r) => r.group === k).length })), min, shown);
  return { total: rs.length, shown, min,
    overall: shown ? tallyAll(qs, rs, true) : null,
    groups: rows.map((g): GroupResult => g.hidden
      ? { group: g.key, n: null, hidden: true, why: g.why, results: null }
      : { group: g.key, n: g.n, hidden: false, why: null,
        results: tallyAll(qs, rs.filter((r) => r.group === g.key),
          false) }) };
}
