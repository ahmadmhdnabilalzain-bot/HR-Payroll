import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { canReview } from "./access";
import { CycleBar, Strip } from "./bits";
import { NotAvailable } from "./NotAvailable";
import { ObjectiveCard, okrHref } from "./parts";
import { defaultCycle, inCycle, tally } from "./select";
import { useOkr } from "./store";
import s from "./okr.module.css";

/**
 * `#/okr` and `#/okr/cycle/<id>`: the objectives of a cycle, company
 * first, then the departments, then the people the viewer may see. The
 * tick on each bar is where the cycle says the work should be today.
 */
export function Overview(p: { cycleId?: string | undefined }) {
  const { t: tr } = useLocale();
  const { view, viewer } = useOkr();
  const id = p.cycleId ?? defaultCycle(view).id;
  const cycle = view.cycle(id);
  if (cycle === undefined) return <NotAvailable />;
  const objs = inCycle(view, id);
  const krs = objs.flatMap((o) => o.krs);
  const t = tally(objs, krs);
  const lede = tr(cycle.state === "open" ? "swOkrOps.okrOvLedeOpen"
    : "swOkrOps.okrOvLedeClosed", { cycle: cycle.label });
  const levelHead = { company: tr("swOkrOps.okrCompanyObjectives"),
    department: tr("swOkrOps.okrDepsTitle"),
    personal: tr("swOkrOps.okrOvPersonal") };
  return (
    <section className={s.page} aria-labelledby="okr-h">
      <PageHead id="okr-h"
        state={{ word: cycle.state === "open" ? tr("swW2C.ovOpen")
          : tr("swW2C.ovClosed") }}
        title={tr("swOkrOps.okrOvTitle")} lede={lede}
        actions={(
          <>
            <a className={`${b.btn} ${b.secondary}`} href={okrHref("tree")}>
              {tr("swOkrOps.okrAlignmentTree")}</a>
            {canReview(viewer) && (
              <a className={`${b.btn} ${b.secondary}`}
                href={okrHref("review", id)}>
                {tr("swOkrOps.okrOvReview")}</a>)}
            {!viewer.readOnly && (
              <a className={`${b.btn} ${b.primary}`}
                href={okrHref("new", id)}>
                {tr("swOkrOps.okrNewObjective")}</a>)}
          </>)} />
      <CycleBar current={id} />
      <Strip items={[[tr("swOkrOps.okrObjectives"), t.objectives],
        [tr("swOkrOps.okrKeyResults"), t.krs],
        [tr("swOkrOps.okrAtRisk"), t.atRisk],
        [tr("swOkrOps.okrCheckInsDue"), t.due]]} />
      {(["company", "department", "personal"] as const).map((level) => {
        const list = objs.filter((o) => o.level === level);
        if (list.length === 0) return null;
        return (
          <section key={level} className={s.section}
            aria-labelledby={`okr-${level}`}>
            <h2 id={`okr-${level}`} className={s.h2}>
              {levelHead[level]}</h2>
            <ul className={s.list}>
              {list.map((o) => <ObjectiveCard key={o.id} o={o}
                compact={level !== "company"} />)}
            </ul>
          </section>
        );
      })}
      {objs.length === 0 && <p className={s.muted}>
        {tr("swOkrOps.okrOvEmpty")}</p>}
    </section>
  );
}
