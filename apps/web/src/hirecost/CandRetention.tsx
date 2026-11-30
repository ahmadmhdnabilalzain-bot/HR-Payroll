import h from "../recruiting/recruiting.module.css";
import { hrefOf } from "../demo/route";
import type { CandView } from "../recruiting/log";
import { reqByKey } from "../recruiting/reqs";
import { closedOn, lastActivity } from "./calc";
import { addMonths } from "./model";
import { useHc } from "./use";

/**
 * A candidate's retention line on the Data tab: the date under the
 * company's own setting, or why there is none. It records nothing;
 * the decisions are made on the retention page.
 */
export function CandRetention(p: { c: CandView }) {
  const o = useHc();
  const { say, data, state, hc } = o;
  const r = reqByKey(data, state, p.c.requisitionId);
  const closed = r === null ? null : closedOn(r);
  let text = say("candRetNone");
  if (hc.retentionMonths !== null) {
    if (closed === null) text = say("candRetOpen");
    else {
      const last = lastActivity(p.c);
      text = say("candRetDue", { date: o.day(addMonths(last > closed
        ? last : closed, hc.retentionMonths)) });
    }
  }
  if (!o.staff) return null;
  return (
    <p className={h.quiet} data-cand-retention="">{text}{" "}
      <a href={hrefOf("hirecost", "retention")}>{say("candRetLink")}</a>
    </p>
  );
}
