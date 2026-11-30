import { PageHead } from "../ui/templates";
import { Strip } from "./bits";
import { canNudge } from "./access";
import { KrRow, okrHref } from "./parts";
import { atRisk, needing } from "./select";
import { useOkr } from "./store";
import s from "./okr.module.css";

/**
 * `#/okr/checkins`: the weekly nudge. What of mine is due a check-in
 * or at risk, and for a manager what is slipping in the team. The list
 * is made by the app, so nobody reads a sheet to find it.
 */
export function CheckIns() {
  const { view, viewer, d } = useOkr();
  const due = needing(view, viewer.me);
  const team = viewer.role === "it" ? [] : atRisk(view.krs).filter((k) =>
    k.ownerId !== viewer.me && view.cycle(k.cycleId)?.state === "open" &&
    (viewer.role === "hr" || viewer.role === "gm" ||
      canNudge(viewer, k.ownerId)));
  const asOf = d.people.asOf;
  return (
    <section className={s.page} aria-labelledby="ci-h">
      <PageHead id="ci-h"
        state={{ word:
          due.length > 0 ? `${due.length} due` : "Up to date" }}
        title="Check-ins"
        lede={`A check-in takes a minute: the new number, how confident you
          are, a line. Due means seven days or more since the last one
          (as at ${asOf}).`}
        back={{ label: "Objectives", href: okrHref() }} />
      <Strip items={[["Mine to do", due.length],
        ["At risk in the team", team.length]]} />
      <section className={s.section} aria-labelledby="ci-mine">
        <h2 id="ci-mine" className={s.h2}>Mine</h2>
        {due.length === 0 ? <p className={s.muted}>Nothing is due. You
          are up to date.</p> : (
          <ul className={s.krs}>
            {due.map((k) => <KrRow key={k.id} k={k}
              showObjective={view.obj(k.objectiveId)} />)}
          </ul>)}
      </section>
      {team.length > 0 && (
        <section className={s.section} aria-labelledby="ci-team">
          <h2 id="ci-team" className={s.h2}>Slipping in the team</h2>
          <ul className={s.krs}>
            {team.map((k) => <KrRow key={k.id} k={k}
              showObjective={view.obj(k.objectiveId)} />)}
          </ul>
        </section>)}
    </section>
  );
}
