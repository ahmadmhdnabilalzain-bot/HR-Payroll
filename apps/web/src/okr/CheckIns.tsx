import { useLocale } from "../i18n/LocaleProvider";
import { Empty, PageHead } from "../ui/templates";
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
  const { t } = useLocale();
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
        state={{ word: due.length > 0
          ? t("swW2C.ciDueN", { count: due.length })
          : t("swW2C.ciUpToDate") }}
        title={t("swOkrOps.okrCisTitle")}
        lede={t("swOkrOps.okrCisLede", { asOf })}
        back={{ label: t("swOkrOps.okrObjectives"), href: okrHref() }} />
      <Strip items={[[t("swOkrOps.okrCisMineToDo"), due.length],
        [t("swOkrOps.okrCisTeamRisk"), team.length]]} />
      <section className={s.section} aria-labelledby="ci-mine">
        <h2 id="ci-mine" className={s.h2}>{t("swOkrOps.okrCisMine")}</h2>
        {due.length === 0 ? <Empty compact
          title={t("swOkrOps.okrCisNone")} /> : (
          <ul className={s.krs}>
            {due.map((k) => <KrRow key={k.id} k={k}
              showObjective={view.obj(k.objectiveId)} />)}
          </ul>)}
      </section>
      {team.length > 0 && (
        <section className={s.section} aria-labelledby="ci-team">
          <h2 id="ci-team" className={s.h2}>{t("swOkrOps.okrCisSlipping")}</h2>
          <ul className={s.krs}>
            {team.map((k) => <KrRow key={k.id} k={k}
              showObjective={view.obj(k.objectiveId)} />)}
          </ul>
        </section>)}
    </section>
  );
}
