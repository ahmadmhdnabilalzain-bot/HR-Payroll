import { personFor } from "../../demo/time-off";
import { useOptionalDemo } from "../../demo/state";
import { canSeePlan, seatMayOpen } from "./model";
import { href } from "./parts";
import { useSay } from "./words";
import s from "./devplan.module.css";

/**
 * "Development plan" for one person, shown beside an appraisal result or
 * a career lattice only while the devplan switch is on, and only where
 * the viewer may open that plan (so the link never leads to "not for
 * you"). Renders nothing otherwise.
 */
export function PlanLink(p: { personId: string }) {
  const demo = useOptionalDemo();
  const say = useSay();
  if (!demo || demo.state.talentOn.devplan !== true) return null;
  const { data, state } = demo;
  if (!seatMayOpen(state)) return null;
  const ok = canSeePlan({ me: state.meId ?? personFor(data, state.role),
    role: state.role, approverId: data.people.person(p.personId)
      ?.approverId ?? null }, p.personId);
  if (!ok) return null;
  return <a className={s.link} href={href("person", p.personId)}>
    {say("planLink")}</a>;
}
