import { count, text, type ExplainStep, type ExplainValue,
  type Explanation }
  from "../components/explain/types";
import type { QResult } from "./results";
import type { Question } from "./types";
import { figureText } from "./figure";
import type { Say } from "./words";

/**
 * The explain drawer's working for one figure of a survey: what was
 * asked, how many answers were counted, the rule that decides whether
 * a team is shown, and how the figure came from the counts. Pure.
 */
export interface Basis {
  surveyId: string;
  /** The team, or null for the whole survey. */
  group: string | null;
  min: number;
  total: number;
}

function stepsOf(r: QResult, say: Say): ExplainStep[] {
  const n = (k: number): ExplainValue =>
    count(k, say("ex.answers", { n: k }));
  if (r.kind === "rating") {
    return [...(r.dist ?? []).map((k, i): ExplainStep => ({
      text: say("ex.rated", { v: i + 1 }), value: n(k) })),
    { text: say("ex.mean", { v: r.mean ?? 0, n: r.n }),
      value: text(figureText(r, say)) }];
  }
  if (r.kind === "yesno") {
    return [{ text: say("ex.yes"), value: n(r.yes ?? 0) },
      { text: say("ex.no"), value: n(r.no ?? 0) }];
  }
  if (r.counts !== undefined) {
    return Object.entries(r.counts).map(([o, k]): ExplainStep =>
      ({ text: o, value: n(k) }));
  }
  return [{ text: say("ex.commentsOnly"), value: n(r.comments?.length ?? 0) }];
}

export function explainFigure(q: Question, r: QResult, b: Basis, say: Say)
  : Explanation {
  const who = b.group ?? say("ex.whole");
  return {
    id: `engage:${b.surveyId}:${q.id}:${b.group ?? "all"}`,
    title: q.text, subject: who,
    summary: say("ex.summary", { n: r.n, who }),
    result: { label: say("ex.result"), value: text(figureText(r, say)) },
    inputs: [
      { label: say("ex.counted"), value: count(r.n, say("ex.answers",
        { n: r.n })), from: say("ex.fromAnswers") },
      { label: say("ex.survey"), value: count(b.total, say("ex.answers",
        { n: b.total })), from: say("ex.fromAnswers") },
      { label: say("ex.min"), value: count(b.min, say("ex.answers",
        { n: b.min })), from: say("ex.fromRule") }],
    rules: [{ text: say("ex.rule", { n: b.min }), status: "convention",
      statusLabel: null, citation: null }],
    steps: stepsOf(r, say),
    notComputed: [say("ex.not")], scope: say("ex.scope") };
}
