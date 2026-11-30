import { count, text, type Explanation } from "../components/explain";
import type { Aggregate, GroupResult } from "./aggregate";
import { COMPETENCIES, type Competency } from "./model";
import { fill, type Words } from "./words";

/**
 * The explain drawer's content for a 360 figure: what it is, the
 * rater count behind it and the rule that lets it show. It carries a
 * count of raters, never who they were.
 */
const label = (w: Words, c: Competency): string => ({
  communication: w.compCommunication, teamwork: w.compTeamwork,
  ownership: w.compOwnership, quality: w.compQuality,
  support: w.compSupport })[c];

export const competencyWord = label;

function base(w: Words, id: string, group: string, subject: string,
  score: number, summary: string, n: number, min: number): Explanation {
  return { id, title: fill(w.exTitle, { group }),
    subject: fill(w.exSubject, { name: subject }), summary,
    result: { label: w.exResult, value: text(`${String(score)} / 5`) },
    inputs: [{ label: w.exInput, value: count(n, String(n)),
      from: w.exFrom }],
    rules: [{ text: fill(w.exRule, { min }), status: "convention",
      statusLabel: null, citation: w.exCite }],
    steps: [], notComputed: [w.exNot], scope: w.exScope };
}

function steps(w: Words, means: GroupResult["means"], n: number)
  : Explanation["steps"] {
  if (means === null) return [];
  const rows = COMPETENCIES.flatMap((c) => means.by[c] === null ? []
    : [{ text: fill(w.exStepMean, { competency: label(w, c), n }),
      value: text(String(means.by[c])) }]);
  return [...rows, { text: w.exStepAll,
    value: text(String(means.all ?? 0)) }];
}

export function groupExplanation(w: Words, cycleId: string,
  subjectId: string, subject: string, groupName: string, g: GroupResult,
  min: number): Explanation {
  const e = base(w, `r360:${cycleId}:${subjectId}:${g.group}`, groupName,
    subject, g.means?.all ?? 0, fill(w.exSummary, { n: g.answered, min }),
    g.answered, min);
  return { ...e, steps: steps(w, g.means, g.answered) };
}

export function overallExplanation(w: Words, cycleId: string,
  subjectId: string, subject: string, a: Aggregate): Explanation {
  const e = base(w, `r360:${cycleId}:${subjectId}:overall`, w.exOverall,
    subject, a.overall?.all ?? 0, w.exOverallSummary, a.overallRaters,
    a.min);
  return { ...e, steps: steps(w, a.overall, a.overallRaters) };
}
