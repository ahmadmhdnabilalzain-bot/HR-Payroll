import { useState } from "react";
import { RowChevron, RowLink } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import { mayRun } from "./access";
import { OpenCycle } from "./OpenCycle";
import { reviewHref, use360 } from "./store";
import { fill, useW } from "./words";
import s from "./review360.module.css";

/** `#/review360`: the 360 cycles the viewer may see, newest last. */
export function Cycles() {
  const { w, f } = useW();
  const { cycles, viewer, d } = use360();
  const [opening, setOpening] = useState(false);
  const seen = cycles.map((c) => ({ c, subjects: c.subjects.filter(
    (v) => viewer.role !== "manager" || viewer.chainOf(v.subjectId)
      .includes(viewer.me)) })).filter((x) => x.subjects.length > 0);
  const apprName = (id: string): string => d.appraisal.cycles()
    .find((x) => x.id === id)?.name ?? id;
  return (
    <section className={s.page} aria-labelledby="r3-h">
      <PageHead id="r3-h" title={w.title} lede={w.lede}
        actions={mayRun(viewer) ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpening(true)}>{w.openCycle}</button>)
          : undefined} />
      <Card container pad="none">
      <ul className={s.rows} aria-label={w.cycles}>
        {seen.map(({ c, subjects }) => {
          const got = subjects.reduce((n, v) => n + v.answers.length, 0);
          const asked = subjects.reduce((n, v) => n + v.raters.filter(
            (r) => r.confirmed).length + (v.managerId === null ? 0 : 1), 0);
          return (
            <li key={c.id}>
              <RowLink href={reviewHref("cycle", c.id)} className={s.row}>
                <span className={s.rowMain}>{c.name}
                  <small>{fill(w.cycleLede, { cycle: apprName(
                    c.appraisalCycleId), min: c.minRaters })}</small></span>
                <span className={s.actions}>
                  <span>{c.state === "open" ? w.stateOpen
                    : w.stateClosed}</span>
                  <span>{f("answersIn", { n: got, total: asked })}</span>
                  <RowChevron />
                </span>
              </RowLink>
            </li>);
        })}
      </ul>
      </Card>
      {seen.length === 0 && (<>
        <Empty compact title={w.none} why={w.cyclesWhy} />
        <p className={s.muted}>{w.cyclesHow}</p>
      </>)}
      {mayRun(viewer) && (
        <OpenCycle open={opening} onClose={() => setOpening(false)} />)}
    </section>
  );
}
