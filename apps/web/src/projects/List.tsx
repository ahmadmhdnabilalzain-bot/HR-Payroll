import { useState } from "react";
import { Explainable } from "../components/explain";
import { RowLink } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { Empty, PageHead } from "../ui/templates";
import { NewProject } from "./Forms";
import { PlanPill, ProjectStatusPill, projectHref, resourcesHref, useP }
  from "./parts";
import { rollupExplain } from "./explain";
import { gridOf, loads, mayPlan, metricsOf, projectsOf } from "./select";
import s from "./projects.module.css";

/** `#/projects`: every project with its progress, hours against the
 * plan and overdue tasks. Each row opens the project's status page. */
export function ListPage() {
  const w = useP();
  const { say, state, data, today, ex } = w;
  const [making, setMaking] = useState(false);
  const rows = projectsOf(state).map((pj) => ({ pj,
    m: metricsOf(state, pj, today) }));
  const running = rows.filter((r) => loads(r.pj));
  const overdue = rows.reduce((n, r) => n + r.m.overdue.length, 0);
  const grid = gridOf(data, state, today, 1);
  const over = grid.rows.filter((r) => r.cells[0]?.fit === "over");
  return (
    <div className={s.page}>
      <PageHead title={say("p.title")} lede={say("p.lede")}
        actions={mayPlan(state) ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            aria-expanded={making}
            onClick={() => setMaking(!making)}>{say("p.new")}</button>
        ) : undefined} />
      <div className={s.bar}>
        <a className={`${b.btn} ${b.secondary}`} href={resourcesHref()}>
          {say("p.resources")}</a>
      </div>
      <div className={s.tiles}>
        <div className={s.tile} data-testid="tile">
          <span className={s.tileLabel}>{say("p.tileRunning")}</span>
          <span className={s.tileValue}>
            <Explainable explanation={rollupExplain(ex, {
              id: "prj:running", title: say("x.roll.running"),
              subject: say("x.roll.all"),
              summary: say("x.roll.runningSummary"),
              result: say("x.roll.running"),
              parts: running.map((r) => ({ text: w.projectName(r.pj),
                n: 1 })) })}>{running.length}</Explainable></span>
        </div>
        <div className={s.tile} data-testid="tile">
          <span className={s.tileLabel}>{say("p.tileOverdue")}</span>
          <span className={s.tileValue}>
            <Explainable explanation={rollupExplain(ex, {
              id: "prj:overdue-all", title: say("x.od.title"),
              subject: say("x.roll.all"),
              summary: say("x.roll.overdueSummary"),
              result: say("x.od.result"),
              parts: rows.map((r) => ({ text: w.projectName(r.pj),
                n: r.m.overdue.length })) })}>{overdue}</Explainable>
          </span>
        </div>
        <RowLink className={s.tile} data-testid="tile"
          href={resourcesHref()}>
          <span className={s.tileLabel}>{say("p.tileOver")}</span>
          <span className={s.tileValue}>{over.length}</span>
        </RowLink>
      </div>
      {making && mayPlan(state) && <NewProject />}
      <section className={s.block} aria-labelledby="prj-all">
        <h2 id="prj-all" className={s.title}>{say("p.title")}</h2>
        {rows.length === 0 ? (
          <Empty compact title={say("p.none")} why={say("p.noneWhy")} />
        ) : (
          <ul className={s.list}>
            <li className={`${s.row} ${s.rowHead}`} aria-hidden="true">
              <span>{say("p.colProject")}</span>
              <span>{say("p.colStatus")}</span>
              <span>{say("p.colProgress")}</span>
              <span>{say("p.colHours")}</span>
              <span>{say("p.colOverdue")}</span>
            </li>
            {rows.map(({ pj, m }) => (
              <li key={pj.id}>
                <RowLink nested className={s.row} href={projectHref(pj.id)}
                  label={say("p.open", { name: w.projectName(pj) })}>
                  <span className={s.who}>{w.projectName(pj)}
                    <span className={s.sub}>{pj.clientId === null
                      ? say("p.internal", { owner: w.name(pj.ownerId) })
                      : w.clientName(pj)}</span>
                  </span>
                  <ProjectStatusPill status={pj.status} />
                  <span className={s.figure}>{say("p.progressOf", {
                    done: m.progress.done, total: m.progress.total,
                    pct: m.progress.pct })}</span>
                  <span className={s.figure}>
                    {m.plan.planned === 0 ? say("p.ps.none")
                      : m.plan.state === "untracked" ? say(
                        "p.hoursUntracked", { planned: w.hrs(
                          m.plan.planned) })
                        : say("p.hoursOf", { used: w.hrs(m.plan.used),
                          planned: w.hrs(m.plan.planned) })}
                    <span className={s.sub}>
                      <PlanPill state={m.plan.state} /></span>
                  </span>
                  <span className={s.figure}>{m.overdue.length === 0
                    ? say("p.overdueNone") : say("p.overdueN",
                      { n: m.overdue.length })}</span>
                </RowLink>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
