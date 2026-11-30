import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { Strip } from "./bits";
import { NotAvailable } from "./NotAvailable";
import { ObjectiveCard, okrHref } from "./parts";
import { atRisk, ownedBy, tally } from "./select";
import { useOkr } from "./store";
import s from "./okr.module.css";

/**
 * `#/okr/me` and `#/okr/person/<id>`: a person's objectives. Their own
 * page also offers to draft the next ones. What the viewer may see of
 * someone else is decided by the visibility rule, so a stranger sees
 * the department work this person owns and nothing personal.
 */
export function Person(p: { id: string | "me" }) {
  const { view, viewer, d } = useOkr();
  const id = p.id === "me" ? viewer.me : p.id;
  const who = d.people.person(id);
  if (who === null) return <NotAvailable />;
  const mine = id === viewer.me;
  const objs = ownedBy(view, id).sort((a, b2) =>
    (view.cycle(a.cycleId)?.state === "open" ? 0 : 1) -
    (view.cycle(b2.cycleId)?.state === "open" ? 0 : 1));
  const krs = objs.flatMap((o) => o.krs);
  const t = tally(objs, krs);
  return (
    <section className={s.page} aria-labelledby="per-h">
      <PageHead id="per-h"
        state={{ word:
          mine ? "Mine" : "Read only" }}
        title={mine ? "My OKRs" : who.name.en}
        lede={mine ? "Your objectives and key results, and how they line " +
          "up with your department's." : `${who.role.en}, ${
          who.department.en}.`}
        back={{ label: "Objectives", href: okrHref() }}
        actions={mine && !viewer.readOnly ? (
          <a className={`${b.btn} ${b.primary}`} href={okrHref("new")}>
            Draft my next OKRs</a>) : undefined} />
      <Strip items={[["Objectives", t.objectives], ["Key results", t.krs],
        ["At risk", atRisk(krs).length], ["Check-ins due", t.due]]} />
      {objs.length === 0 ? (
        <p className={s.muted}>{mine ? "You have no objective yet. " +
          "Draft one from your role and the last cycle: it takes a minute."
          : "There is nothing here that you may see."}</p>
      ) : (
        <ul className={s.list}>
          {objs.map((o) => <ObjectiveCard key={o.id} o={o} />)}
        </ul>)}
    </section>
  );
}
