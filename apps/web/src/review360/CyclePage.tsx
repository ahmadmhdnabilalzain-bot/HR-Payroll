import { Outside } from "../shell/Outside";
import { RowChevron, RowLink } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { mayRun } from "./access";
import { nineHref, reviewHref, use360, useDo360 } from "./store";
import { useW } from "./words";
import s from "./review360.module.css";

/**
 * `#/review360/cycle/<id>`: one cycle. Who is being reviewed, how many
 * raters are chosen and how many answers are in, and for HR the close
 * of the collection. Counts only: never who has answered what.
 */
export function CyclePage(p: { id: string }) {
  const { w, f } = useW();
  const { cycles, viewer, name, d } = use360();
  const run = useDo360();
  const c = cycles.find((x) => x.id === p.id);
  if (c === undefined) return <Outside />;
  const subjects = c.subjects.filter((v) => viewer.role !== "manager" ||
    viewer.chainOf(v.subjectId).includes(viewer.me));
  if (subjects.length === 0) return <Outside />;
  const apprName = d.appraisal.cycles().find((x) =>
    x.id === c.appraisalCycleId)?.name ?? c.appraisalCycleId;
  return (
    <section className={s.page} aria-labelledby="r3c-h">
      <PageHead id="r3c-h" title={c.name}
        back={{ label: w.backCycles, href: reviewHref() }}
        lede={f("cycleLede", { cycle: apprName, min: c.minRaters })}
        meta={<span>{c.state === "open" ? w.stateOpen : w.stateClosed}
          . {f("people", { n: subjects.length })}</span>}
        actions={(
          <>
            <a className={`${b.btn} ${b.secondary}`}
              href={nineHref(c.appraisalCycleId)}>{w.navNine}</a>
            {mayRun(viewer) && c.state === "open" && (
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => run({ kind: "close", cycleId: c.id },
                  w.closed)}>{w.close}</button>)}
          </>)} />
      {mayRun(viewer) && c.state === "open" &&
        <p className={s.muted}>{w.closeWhy}</p>}
      <Card container pad="none">
      <ul className={s.rows} aria-label={w.subjects}>
        {subjects.map((v) => {
          const chosen = v.raters.filter((r) => r.confirmed).length +
            (v.managerId === null ? 0 : 1);
          const waiting = v.raters.filter((r) => !r.confirmed).length;
          return (
            <li key={v.subjectId}>
              <RowLink className={s.row}
                href={reviewHref("subject", c.id, v.subjectId)}>
                <span className={s.rowMain}>{name(v.subjectId)}
                  <small>{f("answersIn", { n: v.answers.length,
                    total: chosen })}{waiting > 0 ? `. ${f("suggestedN",
                    { n: waiting })}` : ""}</small></span>
                <span className={s.actions}>
                  <span>{v.released ? w.released : w.notReleased}</span>
                  <RowChevron />
                </span>
              </RowLink>
            </li>);
        })}
      </ul>
      </Card>
    </section>
  );
}
