import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { canReview } from "./access";
import { CycleBar, Strip } from "./bits";
import { NotAvailable } from "./NotAvailable";
import { LEVEL_WORD, ObjectiveCard, okrHref } from "./parts";
import { defaultCycle, inCycle, tally } from "./select";
import { useOkr } from "./store";
import s from "./okr.module.css";
import { theEmployer } from "../tenant/say";

/**
 * `#/okr` and `#/okr/cycle/<id>`: the objectives of a cycle, company
 * first, then the departments, then the people the viewer may see. The
 * tick on each bar is where the cycle says the work should be today.
 */
export function Overview(p: { cycleId?: string | undefined }) {
  const { view, viewer } = useOkr();
  const id = p.cycleId ?? defaultCycle(view).id;
  const cycle = view.cycle(id);
  if (cycle === undefined) return <NotAvailable />;
  const objs = inCycle(view, id);
  const krs = objs.flatMap((o) => o.krs);
  const t = tally(objs, krs);
  const lede = `${cycle.label}, ${cycle.state === "open" ? "open"
    : "closed"}. What ${theEmployer()} is working towards and how each ` +
    "team's " +
    "work lines up.";
  return (
    <section className={s.page} aria-labelledby="okr-h">
      <PageHead id="okr-h"
        state={{ word:
          cycle.state === "open" ? "Open" : "Closed" }}
        title="Objectives and key results" lede={lede}
        actions={(
          <>
            <a className={`${b.btn} ${b.secondary}`} href={okrHref("tree")}>
              Alignment tree</a>
            {canReview(viewer) && (
              <a className={`${b.btn} ${b.secondary}`}
                href={okrHref("review", id)}>Quarterly review</a>)}
            {!viewer.readOnly && (
              <a className={`${b.btn} ${b.primary}`}
                href={okrHref("new", id)}>New objective</a>)}
          </>)} />
      <CycleBar current={id} />
      <Strip items={[["Objectives", t.objectives],
        ["Key results", t.krs], ["At risk", t.atRisk],
        ["Check-ins due", t.due]]} />
      {(["company", "department", "personal"] as const).map((level) => {
        const list = objs.filter((o) => o.level === level);
        if (list.length === 0) return null;
        return (
          <section key={level} className={s.section}
            aria-labelledby={`okr-${level}`}>
            <h2 id={`okr-${level}`} className={s.h2}>
              {LEVEL_WORD[level]} objectives</h2>
            <ul className={s.list}>
              {list.map((o) => <ObjectiveCard key={o.id} o={o}
                compact={level !== "company"} />)}
            </ul>
          </section>
        );
      })}
      {objs.length === 0 && <p className={s.muted}>Nothing is planned for
        this cycle yet. Start with a new objective: it can be drafted
        from your role and the last cycle.</p>}
    </section>
  );
}
