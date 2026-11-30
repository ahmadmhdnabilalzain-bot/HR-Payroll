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
  const { view, d } = useOkr();
  const name = useName();
  return (
    <section className={s.page} aria-labelledby="deps-h">
      <PageHead id="deps-h"
        state={{ word: "Open to all staff" }} title="Department objectives"
        lede="Each department's objectives are open to all staff of the
          bank: it is how everyone sees what the others are working on."
        back={{ label: "Objectives", href: okrHref() }} />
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
                <span className={s.meta}>Head: {name(d.okr.heads[dep.id]
                  ?? "")}. {objs.length} objectives, {atRisk(krs).length}
                  {" "}key results at risk.</span>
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
  const { view, d, viewer } = useOkr();
  const dep = d.departments().find((x) => x.id === p.id);
  if (dep === undefined || viewer.role === "it") return <NotAvailable />;
  const objs = inDepartment(view, dep.id);
  const t = tally(objs, objs.flatMap((o) => o.krs));
  return (
    <section className={s.page} aria-labelledby="dep-h">
      <PageHead id="dep-h" title={dep.name.en}
        lede="Objectives and key results of the department, and of the
          people in it that you may see."
        back={{ label: "Departments", href: okrHref("departments") }}
        actions={viewer.readOnly ? undefined : (
          <a className={`${b.btn} ${b.secondary}`}
            href={okrHref("new")}>New objective</a>)} />
      <Strip items={[["Objectives", t.objectives],
        ["Key results", t.krs], ["At risk", t.atRisk],
        ["Check-ins due", t.due]]} />
      <ul className={s.list}>
        {objs.map((o) => <ObjectiveCard key={o.id} o={o}
          compact={o.level === "personal"} />)}
      </ul>
      {objs.length === 0 && <p className={s.muted}>Nothing to show here.
      </p>}
    </section>
  );
}
