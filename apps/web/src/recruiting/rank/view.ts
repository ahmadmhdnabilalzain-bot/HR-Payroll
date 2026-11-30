import { SEEDED_CVS, skillsFor } from "../../demo/data/recruiting-cv";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { rightsFor } from "../access";
import { candScore } from "../cand";
import { readCv } from "../cv/read";
import { EDU_LEVELS, type CvFields, type EduLevel } from "../cv/types";
import { candViews, isClosed, liveEntries, type CandView } from "../log";
import { reqViews, type ReqView } from "../reqs";
import { rank, type RankRow } from "./rank";
import { weightsOf, type WeightsNow } from "./weights";

/**
 * A requisition's ranking as the screen shows it: the candidates the
 * viewer may open who are still in the pipeline, their CV fields (saved
 * from the CV reader, else read from the seeded CV text by the same
 * rules), their scorecard average, and the requisition's weights.
 */

export type CvFrom = "saved" | "seeded" | "none";

const eduOf = (x: string): EduLevel =>
  (EDU_LEVELS as readonly string[]).includes(x) ? x as EduLevel : "none";

/** The CV fields of one candidate, and where they came from. */
export function cvOf(s: Pick<DemoState, "recLog">, c: Pick<CandView, "id">,
  skills: readonly string[]): { cv: CvFields | null; from: CvFrom } {
  const saved = liveEntries(s).filter((e) => e.op.kind === "cv-fields" &&
    e.op.candId === c.id).at(-1);
  if (saved !== undefined && saved.op.kind === "cv-fields") {
    return { from: "saved", cv: { years: saved.op.years,
      skills: [...saved.op.skills], education: eduOf(saved.op.education) } };
  }
  const text = SEEDED_CVS[c.id];
  if (text === undefined) return { cv: null, from: "none" };
  const r = readCv(text, skills);
  return { from: "seeded", cv: { years: r.years.value,
    skills: r.skills.value, education: r.education.value } };
}

/** The requisitions the viewer may rank: all open ones for HR and the
 * General manager, a manager's own, nobody else's. */
export function rankReqs(d: DemoData, s: DemoState): ReqView[] {
  const me = personFor(d, s.role);
  return reqViews(d, s).filter((r) => r.status !== "filled" &&
    (s.role === "hr" || s.role === "gm" || (s.role === "manager" &&
      (r.hiringManagerId === me || r.request.raisedById === me))));
}

export interface Ranking {
  req: ReqView;
  weights: WeightsNow;
  skills: readonly string[];
  rows: RankRow[];
  from: Readonly<Record<string, CvFrom>>;
}

export function rankingOf(d: DemoData, s: DemoState, req: ReqView)
  : Ranking {
  const skills = skillsFor(req.jobKey);
  const weights = weightsOf(s, req.key);
  const cands = candViews(d, s).filter((c) => c.requisitionId === req.key
    && !isClosed(c) && rightsFor(d, s, c).open);
  const from: Record<string, CvFrom> = {};
  const inputs = cands.map((c) => {
    const x = cvOf(s, c, skills);
    from[c.id] = x.from;
    return { id: c.id, name: c.name, appliedIso: c.appliedIso, cv: x.cv,
      interview: candScore(d, s, c).score };
  });
  return { req, weights, skills, from,
    rows: rank(inputs, weights.weights, skills.length) };
}
