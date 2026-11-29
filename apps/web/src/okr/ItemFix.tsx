import { canCheckIn } from "./access";
import { CheckInForm } from "./CheckInForm";
import { useOkr } from "./store";
import s from "../item/item.module.css";

/**
 * The fix on a key result's item page: the check-in, in place. Someone
 * who may not check in (HR, a colleague) is told who does and left the
 * ask, remind and escalate steps the item page already has.
 */
export function OkrFix(p: { krId: string }) {
  const { view, viewer } = useOkr();
  const k = view.kr(p.krId);
  const o = k === undefined ? undefined : view.obj(k.objectiveId);
  if (k === undefined || o === undefined) return null;
  if (view.cycle(k.cycleId)?.state === "closed") {
    return <p className={s.quiet}>The cycle is closed: this result is
      final.</p>;
  }
  if (!canCheckIn(viewer, k, o)) {
    return <p className={s.quiet}>The owner checks in. Remind or ask them
      below.</p>;
  }
  return <CheckInForm k={k} />;
}
