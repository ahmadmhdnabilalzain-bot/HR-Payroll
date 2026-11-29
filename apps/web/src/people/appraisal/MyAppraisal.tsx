import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { PageHead } from "../../ui/templates";
import s from "../team/team.module.css";
import { cycleViews, reviewOf } from "./model";
import { Review } from "./Review";
import { W } from "./words";

/**
 * `#/me/appraisal`: the person's own appraisal in the current cycle, or
 * `#/me/appraisal/<review id>` for one of theirs. The record page does
 * the rest; this only finds the review.
 */
export function MyAppraisal(p: { rest: string[] }) {
  const { data, state } = useDemo();
  if (p.rest[0] !== undefined) return <Review id={p.rest[0]} />;
  const me = personFor(data, state.role);
  const open = cycleViews(data, state).find((c) =>
    c.spec.id === "cyc-2026" && c.stage !== "draft");
  const r = open === undefined ? undefined
    : reviewOf(data, state, me, open.spec.id);
  if (r !== undefined) return <Review id={r.id} />;
  return (
    <div className={s.page}>
      <PageHead title={W.mine} lede={W.noReview} />
    </div>
  );
}
