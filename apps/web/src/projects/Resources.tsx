import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { canSee } from "../demo/time-off";
import { Empty, PageHead } from "../ui/templates";
import { Card, StatTile } from "../ui/kit";
import { rollupExplain, weekExplain } from "./explain";
import { listHref, useP } from "./parts";
import { gridOf, projectOf } from "./select";
import type { Fit } from "./calc";
import type { CSSProperties } from "react";
import s from "./projects.module.css";

const WEEKS = 6;

/** `#/projects/resources`: a plain week grid. One row for each person
 * planned on a running project, one column for each week; each cell is
 * the planned hours against the week's capacity (shift hours less leave
 * signed off), with the working one press away. */
export function Resources() {
  const w = useP();
  const { say, state, data, today, ex } = w;
  const grid = gridOf(data, state, today, WEEKS);
  const first = grid.weeks[0] ?? today;
  const count = (fit: Fit): { text: string; n: number }[] =>
    grid.rows.filter((r) => r.cells[0]?.fit === fit).map((r) => ({
      text: w.name(r.personId), n: 1 }));
  const word = (fit: Fit, diff: number): string => fit === "over"
    ? say("p.res.over", { h: w.num(diff) }) : fit === "fit"
      ? say("p.res.fit") : fit === "under"
        ? say("p.res.under", { h: w.num(diff) }) : say("p.res.away");
  const tile = (fit: Fit, label: Parameters<typeof say>[0],
    id: string): React.ReactNode => (
    <div data-testid="tile">
      <StatTile label={<>{say(label)}{" "}{say("p.res.thisWeek")}</>}
        value={
          <Explainable explanation={rollupExplain(ex, { id: `prj:${id}`,
            title: say(label), subject: say("x.roll.week",
              { date: w.date(first) }), summary: say("x.roll.weekSummary"),
            result: say(label), parts: count(fit) })}>
            {count(fit).length}</Explainable>} />
    </div>);
  return (
    <div className={s.page}>
      <PageHead title={say("p.res.title")} lede={say("p.res.lede")}
        back={{ label: say("p.back"), href: listHref() }} />
      <div className={s.tiles}>
        {tile("over", "p.res.tileOver", "over-now")}
        {tile("fit", "p.res.tileFit", "fit-now")}
        {tile("under", "p.res.tileFree", "under-now")}
      </div>
      <p className={s.quiet}>{say("p.res.legend")}</p>
      <p className={s.quiet}>{say("p.res.why")}</p>
      {grid.rows.length === 0 ? (
        <Empty compact title={say("p.res.none")} />
      ) : (
        <Card pad="none" container>
          <div className={s.gridBox} role="region"
            aria-label={say("p.res.title")} tabIndex={0}>
            <div className={s.grid} role="table"
              style={{ "--weeks": WEEKS } as CSSProperties}>
              <div className={`${s.gridRow} ${s.gridHead}`} role="row">
                <span className={s.gridName} role="columnheader">
                  {say("p.res.person")}</span>
                {grid.weeks.map((wk) => (
                  <span key={wk} className={s.gridWeek} role="columnheader">
                    {say("p.res.weekOf", { date: w.date(wk) })}</span>))}
              </div>
              {grid.rows.map((r) => (
                <div key={r.personId} className={s.gridRow} role="row">
                  <span className={s.gridName} role="rowheader">
                    {canSee(data, state, r.personId) ? (
                      <a href={hrefOf("people", r.personId)}>
                        {w.name(r.personId)}</a>) : w.name(r.personId)}
                  </span>
                  {r.cells.map((c) => {
                    const diff = Math.abs(c.cap.capacity - c.load);
                    const fit = word(c.fit, diff);
                    return (
                      <span key={c.week} className={s.gridWeek}
                        role="cell">
                        <Explainable explanation={weekExplain(ex, {
                          personId: r.personId, name: w.name(r.personId),
                          date: w.date(c.week), cap: c.cap,
                          waiting: c.waiting, skipped: c.skipped,
                          loads: c.loads.map((l) => ({ project:
                            projectOf(state, l.projectId)?.name[w.lang] ??
                            l.projectId, minutes: l.minutes })) })}>
                          <span className={s.cell} data-fit={c.fit}
                            aria-label={say("p.res.cellLabel", {
                              name: w.name(r.personId),
                              date: w.date(c.week), load: w.num(c.load),
                              cap: w.num(c.cap.capacity), fit })}>
                            <span>{say("p.res.cell", { load: w.num(c.load),
                              cap: w.num(c.cap.capacity) })}</span>
                            <span className={s.cellFit}>{fit}</span>
                          </span>
                        </Explainable>
                      </span>);
                  })}
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
