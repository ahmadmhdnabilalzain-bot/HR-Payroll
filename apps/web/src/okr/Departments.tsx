import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { Strip } from "./bits";
import { NotAvailable } from "./NotAvailable";
import { Bar, ObjectiveCard, okrHref, useName } from "./parts";
import { atRisk, inDepartment, tally } from "./select";
import { useOkr } from "./store";
import { weightedMean } from "./math";
import s from "./okr.module.css";

/** `#/okr/departments`: every department, how far along it is. */
export function Departments() {
  const { t } = useLocale();
  const { view, d } = useOkr();
  const name = useName();
  return (
    <section className={s.page} aria-labelledby="deps-h">
      <PageHead id="deps-h"
        state={{ word: t("swW2C.depOpenAll") }}
        title={t("swOkrOps.okrDepsTitle")}
        lede={t("swOkrOps.okrDepsLede")}
        back={{ label: t("swOkrOps.okrObjectives"), href: okrHref() }} />
      <ul className={s.list}>
        {d.departments().map((dep) => {
          const objs = inDepartment(view, dep.id).filter((o) =>
            o.level === "department");
          const krs = objs.flatMap((o) => o.krs);
          return (
            <li key={dep.id} className={s.card}>
              <div className={s.cardHead}>
                <h2 className={s.cardTitle}>
                  <a href={okrHref("department", dep.id)}>{dep.name.en}</a>
                </h2>
                <span className={s.meta}>{t("swOkrOps.okrDepsMeta", {
                  head: name(d.okr.heads[dep.id] ?? ""), objs: objs.length,
                  risk: atRisk(krs).length })}</span>
              </div>
              <Bar progress={weightedMean(objs.map((o) => ({
                value: o.progress, weight: 1 })))} label={dep.name.en} />
            </li>);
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
    <section className={s.page} aria-labelledby="dep-h">
      <PageHead id="dep-h" title={dep.name.en}
        lede={t("swOkrOps.okrDepLede")}
        back={{ label: t("swOkrOps.okrDepartments"),
          href: okrHref("departments") }}
        actions={viewer.readOnly ? undefined : (
          <a className={`${b.btn} ${b.secondary}`}
            href={okrHref("new")}>{t("swOkrOps.okrNewObjective")}</a>)} />
      <Strip items={[[t("swOkrOps.okrObjectives"), tl.objectives],
        [t("swOkrOps.okrKeyResults"), tl.krs],
        [t("swOkrOps.okrAtRisk"), tl.atRisk],
        [t("swOkrOps.okrCheckInsDue"), tl.due]]} />
      <ul className={s.list}>
        {objs.map((o) => <ObjectiveCard key={o.id} o={o}
          compact={o.level === "personal"} />)}
      </ul>
      {objs.length === 0 && <p className={s.muted}>
        {t("swOkrOps.okrDepEmpty")}</p>}
    </section>
  );
}
