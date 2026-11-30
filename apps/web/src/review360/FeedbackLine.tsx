import { ExplainLink } from "../components/explain";
import { maySeeResult } from "./access";
import { aggregate } from "./aggregate";
import { overallExplanation } from "./explain";
import { reviewHref, use360 } from "./store";
import { useW } from "./words";
import s from "./review360.module.css";

/**
 * The 360 aggregate as one read-only input line in an appraisal
 * review (the only place the appraisal screens know about 360). It
 * shows the pooled overall figure, never the groups or comments, and
 * changes no rating. It is nothing for a person who may not read the
 * result, so the review shows no gap and no hint of a hidden group.
 */
export function FeedbackLine(p: { employeeId: string;
  apprCycleId: string }) {
  const { w, f } = useW();
  const { cycles, viewer, name } = use360();
  const hit = cycles.flatMap((c) => c.subjects.filter((v) =>
    c.appraisalCycleId === p.apprCycleId && v.subjectId === p.employeeId)
    .map((v) => ({ c, v }))).find((x) =>
    maySeeResult(viewer, x.v.subjectId, x.v.released));
  if (hit === undefined) return null;
  const a = aggregate(hit.v, hit.c.minRaters);
  return (
    <p className={s.muted} data-testid="r360-line">
      <strong>{w.lineHead}. </strong>
      {a.overall === null ? w.lineNone : (
        <ExplainLink explanation={overallExplanation(w, hit.c.id,
          hit.v.subjectId, name(hit.v.subjectId), a)}>
          {f("lineValue", { score: a.overall.all ?? 0,
            n: a.overallRaters })}</ExplainLink>)}
      {" "}<a href={reviewHref("subject", hit.c.id, hit.v.subjectId)}>
        {w.lineOpen}</a>. {w.lineNote}
    </p>
  );
}
