import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { canSee } from "../demo/time-off";
import { RowLink } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { Empty, PageHead, StatusPill } from "../ui/templates";
import { monthOf } from "../billing/dates";
import { tasksInPhase, phaseState, progressOf, usedByPerson } from "./calc";
import { hoursExplain, overdueExplain, plannedExplain, progressExplain }
  from "./explain";
import { AddPhase, AddTask, AssignPerson } from "./Forms";
import { listHref, PlanPill, ProjectStatusPill, resourcesHref, useP }
  from "./parts";
import { hoursOf, mayPlan, metricsOf, phasesOf, projectOf } from "./select";
import type { ProjectStatus } from "./types";
import type { WordKey } from "./words";
import s from "./projects.module.css";

const NEXT: Record<ProjectStatus, readonly [ProjectStatus, WordKey][]> = {
  planning: [["active", "p.resume"]],
  active: [["on-hold", "p.hold"], ["done", "p.finish"]],
  "on-hold": [["active", "p.resume"], ["done", "p.finish"]],
  done: [["active", "p.resume"]],
};

/** `#/projects/<id>`: one project's progress, hours used against the
 * plan, overdue tasks, phases, people and tasks, each figure with its
 * working. */
export function StatusPage(p: { id: string }) {
  const w = useP();
  const { say, state, data, dispatch, today, ex, me } = w;
  const pj = projectOf(state, p.id);
  if (pj === undefined) return (
    <div className={s.page}>
      <PageHead title={say("p.title")}
        back={{ label: say("p.back"), href: listHref() }} />
      <p className={s.quiet}>{say("p.unknown")}</p>
    </div>);
  const m = metricsOf(state, pj, today);
  const phases = phasesOf(state, pj.id);
  const act = mayPlan(state);
  const name = w.projectName(pj);
  const used = usedByPerson(hoursOf(state), pj.billingProjectId, today);
  const usedOf = (id: string): number =>
    used.find((u) => u.employeeId === id)?.minutes ?? 0;
  const people = [...new Set(m.staff.map((a) => a.personId))];
  const planRows = m.staff.map((a) => ({ a, name: w.name(a.personId) }));
  const set = (status: ProjectStatus) =>
    dispatch({ type: "prj-status", id: pj.id, status });
  return (
    <div className={s.page}>
      <PageHead title={name} badge={<ProjectStatusPill status={pj.status} />}
        lede={pj.clientId === null
          ? say("p.internalLine", { owner: w.name(pj.ownerId) })
          : say("p.clientLine", { client: w.clientName(pj),
            owner: w.name(pj.ownerId) })}
        back={{ label: say("p.back"), href: listHref() }}
        actions={act ? (
          <span className={s.actions}>
            {NEXT[pj.status].map(([to, key]) => (
              <button key={to} type="button"
                className={`${b.btn} ${b.secondary}`}
                onClick={() => set(to)}>{say(key)}</button>))}
          </span>) : undefined}
        meta={<a href={resourcesHref()}>{say("p.resources")}</a>} />
      <div className={s.tiles}>
        <div className={s.tile} data-testid="tile">
          <span className={s.tileLabel}>{say("p.tileProgress")}</span>
          <span className={s.tileValue}>
            <Explainable explanation={progressExplain(ex, { id: pj.id,
              project: name, progress: m.progress })}>
              {say("p.progressOf", { done: m.progress.done,
                total: m.progress.total, pct: m.progress.pct })}
            </Explainable></span>
        </div>
        <div className={s.tile} data-testid="tile">
          <span className={s.tileLabel}>{say("p.tileHours")}</span>
          <span className={s.tileValue}>
            <Explainable explanation={hoursExplain(ex, { id: pj.id,
              project: name, plan: m.plan, perPerson: used.map((u) => ({
                name: w.name(u.employeeId), minutes: u.minutes })) })}>
              {m.plan.state === "untracked" ? say("p.hoursUntracked",
                { planned: w.hrs(m.plan.planned) })
                : say("p.hoursOf", { used: w.hrs(m.plan.used),
                  planned: w.hrs(m.plan.planned) })}
            </Explainable></span>
          <PlanPill state={m.plan.state} />
        </div>
        <div className={s.tile} data-testid="tile">
          <span className={s.tileLabel}>{say("p.tileOverdueOne")}</span>
          <span className={s.tileValue}>
            <Explainable explanation={overdueExplain(ex, { id: pj.id,
              project: name, today,
              titles: m.overdue.map((t) => t.task.title) })}>
              {m.overdue.length}</Explainable></span>
        </div>
      </div>
      <section className={s.block} aria-labelledby="prj-phases">
        <h2 id="prj-phases" className={s.title}>{say("p.sec.phases")}</h2>
        {phases.length === 0 ? <p className={s.quiet}>
          {say("p.phasesNone")}</p> : (
          <ul className={s.list}>
            {phases.map((ph) => {
              const inside = progressOf(tasksInPhase(m.tasks, ph));
              const st = phaseState(ph, today);
              return (
                <li key={ph.id} className={`${s.row} ${s.rowPlain}`}>
                  <span className={s.who}>{ph.name[w.lang]}
                    <span className={s.sub}>{say("p.range", {
                      from: w.date(ph.start), to: w.date(ph.end) })}</span>
                  </span>
                  <span className={s.figure}>{inside.total === 0
                    ? say("p.phaseNoTasks") : say("p.phaseTasks",
                      { done: inside.done, total: inside.total })}</span>
                  <StatusPill tone={st === "current" ? "ok"
                    : st === "past" ? "done" : "neutral"}>
                    {say(`p.phaseState.${st}` as WordKey)}</StatusPill>
                </li>);
            })}
          </ul>
        )}
        {act && <AddPhase project={pj} />}
      </section>
      <section className={s.block} aria-labelledby="prj-people">
        <h2 id="prj-people" className={s.title}>
          <Explainable explanation={plannedExplain(ex, { id: pj.id,
            project: name, list: planRows })}>
            {say("p.sec.people")}</Explainable></h2>
        {m.staff.length === 0 ? <p className={s.quiet}>
          {say("p.peopleNone")}</p> : (
          <ul className={s.list}>
            {m.staff.map((a) => (
              <li key={a.id}>
                <RowLink nested className={`${s.row} ${s.rowPlain}`}
                  href={canSee(data, state, a.personId)
                    ? hrefOf("people", a.personId) : resourcesHref()}
                  label={w.name(a.personId)}>
                  <span className={s.who}>{w.name(a.personId)}
                    <span className={s.sub}>{say("p.range", {
                      from: w.date(a.from), to: w.date(a.to) })}</span>
                  </span>
                  <span className={s.figure}>{say("p.perWeek",
                    { h: a.hoursPerWeek })}
                  <span className={s.sub}>{pj.billingProjectId === null
                    ? "" : say("p.logged", { h: w.hrs(
                      usedOf(a.personId)) })}</span></span>
                  {act ? (
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      aria-label={say("p.unassignFor", {
                        name: w.name(a.personId), project: name })}
                      onClick={() => dispatch({ type: "prj-unassign",
                        id: a.id })}>{say("p.unassign")}</button>
                  ) : null}
                </RowLink>
              </li>
            ))}
          </ul>
        )}
        {act && <AssignPerson project={pj} />}
      </section>
      <section className={s.block} aria-labelledby="prj-tasks">
        <h2 id="prj-tasks" className={s.title}>{say("p.sec.tasks")}</h2>
        {m.tasks.length === 0 ? (
          <Empty compact title={say("p.tasksNone")} />
        ) : (
          <ul className={s.list}>
            {m.tasks.map((t) => {
              const late = !t.done && t.dueDate < today;
              return (
                <li key={t.id} className={`${s.row} ${s.rowPlain}`}>
                  <span className={s.who}>
                    <span className={t.done ? s.taskDone : undefined}>
                      {t.task.title}</span>
                    <span className={s.sub}>{say("p.task.line", {
                      who: w.name(t.task.assigneeId),
                      date: w.date(t.dueDate) })}</span>
                  </span>
                  <StatusPill tone={t.done ? "done" : late ? "stop" : "ok"}>
                    {say(t.done ? "p.task.done" : late ? "p.task.overdue"
                      : "p.task.open")}</StatusPill>
                  <span />
                  {act && !t.done && (
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      aria-label={say("p.markDoneFor",
                        { title: t.task.title })}
                      onClick={() => dispatch({ type: "task-mark-done",
                        id: t.id, by: me, on: today })}>
                      {say("p.markDone")}</button>)}
                  {act && t.done && t.task.status !== "done" && (
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      aria-label={say("p.reopenFor",
                        { title: t.task.title })}
                      onClick={() => dispatch({ type: "task-reopen",
                        id: t.id })}>{say("p.reopen")}</button>)}
                </li>);
            })}
          </ul>
        )}
        {act && <AddTask project={pj} people={people} />}
      </section>
      <section className={s.block} aria-labelledby="prj-bill">
        <h2 id="prj-bill" className={s.title}>{say("p.sec.billing")}</h2>
        {pj.billingProjectId === null ? (
          <p className={s.quiet}>{say("p.billingNone")}</p>
        ) : (
          <div className={s.bar}>
            <a className={`${b.btn} ${b.secondary}`} href={hrefOf("billing",
              "project", pj.billingProjectId, monthOf(today))}>
              {say("p.billingLink")}</a>
          </div>
        )}
      </section>
    </div>
  );
}
