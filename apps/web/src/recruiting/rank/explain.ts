import {
  count,
  text,
  type ExplainStep,
  type Explanation,
} from "../../components/explain/types";
import type { RankWeights } from "../../demo/recruiting-state";
import type { AtsKey, Say } from "../ats/words";
import { totalText, type RankRow } from "./rank";
import type { CvFrom } from "./view";
import { CRITERIA, type Criterion } from "./weights";

/**
 * The explain drawer for one candidate's ranking total: every
 * criterion's points, its weight and the product, adding up to the
 * total; the CV fields and scorecard average that went in; the rules.
 * Counts are whole numbers (points times weight), so the sum checks.
 */

const LABEL: Record<Criterion, AtsKey> = { skills: "w.skills",
  years: "w.years", education: "w.education", interview: "w.interview" };
const RULE: Record<Criterion, AtsKey> = { skills: "crit.skills",
  years: "crit.years", education: "crit.education",
  interview: "crit.interview" };
const FROM: Record<CvFrom, AtsKey> = { saved: "from.saved",
  seeded: "from.seeded", none: "from.none" };

export interface ExplainCtx {
  say: Say;
  weights: RankWeights;
  /** Weights set on the requisition (true) or the defaults. */
  set: boolean;
  skillCount: number;
  from: CvFrom;
}

function steps(r: RankRow, c: ExplainCtx): ExplainStep[] {
  const each = CRITERIA.map((k): ExplainStep => ({ op: "add",
    text: c.say("x.step", { label: c.say(LABEL[k]), points: r.points[k],
      weight: c.weights[k], product: r.weighted[k] }),
    value: count(r.weighted[k], String(r.weighted[k])) }));
  return [...each, { op: "total", text: c.say("x.stepTotal",
    { total: totalText(r.total) }),
  value: count(r.total, c.say("x.of100", { total: totalText(r.total) }))
  }];
}

export function explainRank(r: RankRow, c: ExplainCtx): Explanation {
  const { say } = c;
  const cv = r.input.cv;
  const from = say(FROM[c.from]);
  const skills = cv === null || cv.skills.length === 0
    ? say("skills.none", { m: c.skillCount })
    : say("skills.n", { n: cv.skills.length, m: c.skillCount,
      list: cv.skills.join(", ") });
  const iv = r.input.interview;
  const cite = say(c.set ? "x.weights" : "x.weightsDefault");
  return {
    id: `rank:${r.input.id}`, title: say("x.title"),
    subject: r.input.name,
    summary: say("x.summary", { total: totalText(r.total) }),
    result: { label: say("x.result"), value: count(r.total,
      say("x.of100", { total: totalText(r.total) })) },
    inputs: [
      { label: say("x.inSkills"), value: text(skills), from },
      { label: say("x.inYears"), value: text(say("years.n",
        { n: cv?.years ?? 0 })), from },
      { label: say("x.inEdu"), value: text(say(`edu.${cv?.education ??
        "none"}` as AtsKey)), from },
      { label: say("x.inInt"), value: text(iv === null ? say("x.intNone")
        : say("x.intOf", { n: iv.toFixed(1) })), from: say("x.fromCards") },
    ],
    rules: CRITERIA.map((k) => ({ text: say(RULE[k], { target:
      c.weights.targetYears }), status: "convention" as const,
    statusLabel: null, citation: cite })),
    steps: steps(r, c),
    notComputed: [say("x.not")],
    scope: say("x.scope"),
  };
}
