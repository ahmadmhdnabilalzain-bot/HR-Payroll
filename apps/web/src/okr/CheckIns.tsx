import { useLocale } from "../i18n/LocaleProvider";
import { Empty, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { ListChecks, Users } from "../ui/kit/icons";
import { canNudge } from "./access";
import { okrHref } from "./parts";
import { KrItem } from "./Overview";
import { atRisk, needing } from "./select";
import { useOkr } from "./store";
import s from "./Overview.module.css";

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
    <section className={tpl.page} aria-labelledby="ci-h">
      <PageHead id="ci-h"
        state={{ word: due.length > 0
          ? t("swW2C.ciDueN", { count: due.length })
          : t("swW2C.ciUpToDate") }}
        title={t("swOkrOps.okrCisTitle")}
        lede={t("swOkrOps.okrCisLede", { asOf })}
        back={{ label: t("swOkrOps.okrObjectives"), href: okrHref() }} />
      <ul className={s.grid}>
        <li className={s.tile}>
          <StatTile label={t("swOkrOps.okrCisMineToDo")}
            href={okrHref("me")}
            value={due.length} icon={ListChecks} /></li>
        <li className={s.tile}>
          <StatTile label={t("swOkrOps.okrCisTeamRisk")}
            href={okrHref("report")}
            value={team.length} icon={Users} tone="attention" /></li>
      </ul>
      <Card as="section" labelledBy="ci-mine" pad="md" container>
        <SectionHeader level={2} id="ci-mine"
          title={t("swOkrOps.okrCisMine")} />
        {due.length === 0 ? <Empty compact
          title={t("swOkrOps.okrCisNone")} /> : (
          <ul className={s.rows}>
            {due.map((k) => <KrItem key={k.id} k={k}
              showObjective={view.obj(k.objectiveId)} />)}
          </ul>)}
      </Card>
      {team.length > 0 && (
        <Card as="section" labelledBy="ci-team" pad="md" container>
          <SectionHeader level={2} id="ci-team"
            title={t("swOkrOps.okrCisSlipping")} />
          <ul className={s.rows}>
            {team.map((k) => <KrItem key={k.id} k={k}
              showObjective={view.obj(k.objectiveId)} />)}
          </ul>
        </Card>)}
    </section>
  );
}
