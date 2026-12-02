import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { Avatar, Card, StatTile } from "../ui/kit";
import { CalendarCheck, ListChecks, Target, TriangleAlert }
  from "../ui/kit/icons";
import { weightedMean } from "./math";
import { NotAvailable } from "./NotAvailable";
import { okrHref, useName } from "./parts";
import { KrBar, ObjCard } from "./Overview";
import { atRisk, inDepartment, tally } from "./select";
import { useOkr } from "./store";
import s from "./Overview.module.css";

/** `#/okr/departments`: every department, how far along it is. */
export function Departments() {
  const { t } = useLocale();
  const { view, d } = useOkr();
  const name = useName();
  return (
    <section className={tpl.page} aria-labelledby="deps-h">
      <PageHead id="deps-h"
        state={{ word: t("swW2C.depOpenAll") }}
        title={t("swOkrOps.okrDepsTitle")}
        lede={t("swOkrOps.okrDepsLede")}
        back={{ label: t("swOkrOps.okrObjectives"), href: okrHref() }} />
      <ul className={s.grid}>
        {d.departments().map((dep) => {
          const objs = inDepartment(view, dep.id).filter((o) =>
            o.level === "department");
          const krs = objs.flatMap((o) => o.krs);
          const headId = d.okr.heads[dep.id] ?? "";
          return (
            <Card as="li" key={dep.id} pad="md" className={s.half}
              container>
              <div className={s.objHead}>
                {headId !== "" && (
                  <Avatar id={headId} name={name(headId)} size={40} />)}
                <div className={s.rowBody}>
                  <h2 className={s.rowTitle}>
                    <a href={okrHref("department", dep.id)}>{dep.name.en}</a>
                  </h2>
                  <p className={s.meta}>{t("swOkrOps.okrDepsMeta", {
                    head: name(headId), objs: objs.length,
                    risk: atRisk(krs).length })}</p>
                </div>
              </div>
              <KrBar progress={weightedMean(objs.map((o) => ({
                value: o.progress, weight: 1 })))} label={dep.name.en} />
            </Card>);
        })}
      </ul>
    </section>
  );
}

/** `#/okr/department/<id>`: one department's objectives, in full. */
export function Department(p: { id: string }) {
  const { t } = useLocale();
  const { view, d, viewer } = useOkr();
  const dep = d.departments().find((x) => x.id === p.id);
  if (dep === undefined || viewer.role === "it") return <NotAvailable />;
  const objs = inDepartment(view, dep.id);
  const tl = tally(objs, objs.flatMap((o) => o.krs));
  return (
    <section className={tpl.page} aria-labelledby="dep-h">
      <PageHead id="dep-h" title={dep.name.en}
        lede={t("swOkrOps.okrDepLede")}
        back={{ label: t("swOkrOps.okrDepartments"),
          href: okrHref("departments") }}
        actions={viewer.readOnly ? undefined : (
          <a className={`${b.btn} ${b.secondary}`}
            href={okrHref("new")}>{t("swOkrOps.okrNewObjective")}</a>)} />
      <ul className={s.grid}>
        <li className={s.tile}>
          <StatTile flat label={t("swOkrOps.okrObjectives")}
            value={tl.objectives} icon={Target} /></li>
        <li className={s.tile}>
          <StatTile flat label={t("swOkrOps.okrKeyResults")}
            value={tl.krs} icon={ListChecks} /></li>
        <li className={s.tile}>
          <StatTile flat label={t("swOkrOps.okrAtRisk")}
            value={tl.atRisk} icon={TriangleAlert} tone="attention" /></li>
        <li className={s.tile}>
          <StatTile flat label={t("swOkrOps.okrCheckInsDue")}
            value={tl.due} icon={CalendarCheck} /></li>
      </ul>
      <ul className={s.list}>
        {objs.map((o) => <ObjCard key={o.id} o={o}
          compact={o.level === "personal"} />)}
      </ul>
      {objs.length === 0 && (
        <Card pad="md" informational><p className={s.muted}>
          {t("swOkrOps.okrDepEmpty")}</p></Card>)}
    </section>
  );
}
