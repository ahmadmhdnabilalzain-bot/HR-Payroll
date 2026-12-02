import { useLocale } from "../i18n/LocaleProvider";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { ListChecks, Target, TrendingUp, TriangleAlert }
  from "../ui/kit/icons";
import { pctText, shortDay } from "./fmt";
import { okrHref, objHref, PersonName } from "./parts";
import { KrBar, KrItem, KrStatusChip } from "./Overview";
import { atRisk } from "./select";
import { useOkr } from "./store";
import { weightedMean } from "./math";
import s from "./Overview.module.css";

/**
 * `#/okr/dashboard`: for the General manager, the chairman (read only)
 * and HR. Every figure is read from the same key results the owners
 * check in; nothing here is typed. Personal objectives are left out of
 * the chairman's view by the visibility rule, not by this page.
 */
export function Dashboard() {
  const { t } = useLocale();
  const { view, d } = useOkr();
  const open = view.krs.filter((k) => view.cycle(k.cycleId)?.state ===
    "open");
  const company = view.objs.filter((o) => o.level === "company");
  const risky = atRisk(open);
  const fresh = open.filter((k) => k.live || k.daysSince < 14).length;
  const depts = d.departments();
  const heads = d.okr.heads;
  const rows = depts.map((dep) => {
    const objs = view.objs.filter((o) => o.departmentId === dep.id &&
      o.level === "department");
    const krs = open.filter((k) => k.departmentId === dep.id &&
      k.level !== "company");
    return { id: dep.id, name: dep.name.en, objs, krs,
      progress: weightedMean(objs.map((o) => ({ value: o.progress,
        weight: 1 }))), risk: atRisk(krs).length };
  });
  return (
    <section className={tpl.page} aria-labelledby="dash-h">
      <PageHead id="dash-h"
        state={{ word: t("swW2C.dashAsAt", { day: shortDay(view.asOf) }) }}
        title={t("swOkrOps.okrDashTitle")}
        lede={t("swOkrOps.okrDashLede", { day: shortDay(view.asOf) })} />
      <ul className={s.grid}>
        <li className={s.tile}>
          <StatTile label={t("swOkrOps.okrCompanyObjectives")}
            href={okrHref("tree")}
            value={company.length} icon={Target} /></li>
        <li className={s.tile}>
          <StatTile label={t("swOkrOps.okrDashKrsOpen")}
            href={okrHref("report")}
            value={open.length} icon={ListChecks} /></li>
        <li className={s.tile}>
          <StatTile label={t("swOkrOps.okrAtRisk")}
            href={okrHref("checkins")}
            value={risky.length} icon={TriangleAlert} tone="attention" />
        </li>
        <li className={s.tile}>
          <StatTile label={t("swOkrOps.okrDashFresh")}
            href={okrHref("report")}
            value={open.length === 0 ? t("swOkrOps.okrDashNone")
              : pctText(fresh / open.length)} icon={TrendingUp} /></li>
      </ul>
      <Card as="section" labelledBy="dash-co" pad="md" container>
        <SectionHeader level={2} id="dash-co"
          title={t("swOkrOps.okrCompanyObjectives")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swOkrOps.okrCompanyObjectives")}</caption>
            <thead><tr><th scope="col">{t("swOkrOps.okrObjective")}</th>
              <th scope="col">{t("swOkrOps.okrOwner")}</th>
              <th scope="col">{t("swOkrOps.okrDashOwnKrs")}</th>
              <th scope="col">{t("swOkrOps.okrAlignedWork")}</th>
              <th scope="col">{t("swOkrOps.okrState")}</th></tr></thead>
            <tbody>
              {company.map((o) => (
                <tr key={o.id}>
                  <td><a href={objHref(o.id)}>{o.title}</a></td>
                  <td><PersonName id={o.ownerId} /></td>
                  <td><KrBar progress={o.progress} expected={o.expected}
                    label={o.title} /></td>
                  <td><KrBar progress={o.rolled}
                    label={t("swOkrOps.okrAlignedWork")} /></td>
                  <td><KrStatusChip status={o.status} /></td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card as="section" labelledBy="dash-dep" pad="md" container>
        <SectionHeader level={2} id="dash-dep"
          title={t("swOkrOps.okrDepartments")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swOkrOps.okrDepartments")}</caption>
            <thead><tr><th scope="col">{t("swOkrOps.okrDepartment")}</th>
              <th scope="col">{t("swOkrOps.okrDashHead")}</th>
              <th scope="col">{t("swOkrOps.okrObjectives")}</th>
              <th scope="col">{t("swOkrOps.okrProgress")}</th>
              <th scope="col">{t("swOkrOps.okrAtRisk")}</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><a href={okrHref("department", r.id)}>{r.name}</a></td>
                  <td><PersonName id={heads[r.id] ?? ""} /></td>
                  <td>{r.objs.length}</td>
                  <td><KrBar progress={r.progress} label={r.name} /></td>
                  <td>{r.risk}</td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card as="section" labelledBy="dash-risk" pad="md" container>
        <SectionHeader level={2} id="dash-risk"
          title={t("swOkrOps.okrDashRiskNow")} />
        {risky.length === 0 ? <p className={s.muted}>
          {t("swOkrOps.okrDashRiskNone")}</p> : (
          <ul className={s.rows}>
            {risky.map((k) => (
              <KrItem key={k.id} k={k} showObjective={view.obj(
                k.objectiveId)} />))}
          </ul>)}
      </Card>
    </section>
  );
}
