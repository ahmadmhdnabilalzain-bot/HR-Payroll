import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { canSee } from "../demo/time-off";
import { RowLink } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { Empty, PageHead } from "../ui/templates";
import { Card, SectionHeader, StatTile, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { monthOf } from "../billing/dates";
import { tasksInPhase, phaseState, progressOf, usedByPerson } from "./calc";
import type { PhaseState } from "./calc";
import { hoursExplain, overdueExplain, plannedExplain, progressExplain }
  from "./explain";
import { AddPhase, AddTask, AssignPerson } from "./Forms";
import { listHref, PlanPill, ProjectStatusPill, resourcesHref, useP }
  from "./parts";
import { hoursOf, mayPlan, metricsOf, phasesOf, projectOf } from "./select";
import type { ProjectStatus } from "./types";
import type { WordKey } from "./words";
import s from "./projects.module.css";

/** A phase's state as a chip: current is positive, past is info. */
const PHASE_TONE: Record<PhaseState, KitTone> = { current: "positive",
  past: "info", upcoming: "neutral" };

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
        <div data-testid="tile">
          <StatTile label={say("p.tileProgress")} value={
            <Explainable explanation={progressExplain(ex, { id: pj.id,
              project: name, progress: m.progress })}>
              {say("p.progressOf", { done: m.progress.done,
                total: m.progress.total, pct: m.progress.pct })}
            </Explainable>} />
        </div>
        <div data-testid="tile">
          <StatTile label={say("p.tileHours")} value={
            <Explainable explanation={hoursExplain(ex, { id: pj.id,
              project: name, plan: m.plan, perPerson: used.map((u) => ({
                name: w.name(u.employeeId), minutes: u.minutes })) })}>
              {m.plan.state === "untracked" ? say("p.hoursUntracked",
                { planned: w.hrs(m.plan.planned) })
                : say("p.hoursOf", { used: w.hrs(m.plan.used),
                  planned: w.hrs(m.plan.planned) })}
            </Explainable>} sub={<PlanPill state={m.plan.state} />} />
        </div>
        <div data-testid="tile">
          <StatTile label={say("p.tileOverdueOne")} value={
            <Explainable explanation={overdueExplain(ex, { id: pj.id,
              project: name, today,
              titles: m.overdue.map((t) => t.task.title) })}>
              {m.overdue.length}</Explainable>} />
        </div>
      </div>
      <Card as="section" labelledBy="prj-phases" pad="none" container>
        <SectionHeader level={2} id="prj-phases" title={say("p.sec.phases")}
          className={s.head} />
        {phases.length === 0 ? <p className={`${s.quiet} ${s.pad}`}>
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
                  <StatusChip tone={PHASE_TONE[st]}>
                    {say(`p.phaseState.${st}` as WordKey)}</StatusChip>
                </li>);
            })}
          </ul>
        )}
        {act && <div className={s.pad}><AddPhase project={pj} /></div>}
      </Card>
      <Card as="section" labelledBy="prj-people" pad="none" container>
        <SectionHeader level={2} id="prj-people" className={s.head}
          title={<Explainable explanation={plannedExplain(ex, { id: pj.id,
            project: name, list: planRows })}>
            {say("p.sec.people")}</Explainable>} />
        {m.staff.length === 0 ? <p className={`${s.quiet} ${s.pad}`}>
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
        {act && <div className={s.pad}><AssignPerson project={pj} />
        </div>}
      </Card>
      <Card as="section" labelledBy="prj-tasks" pad="none" container>
        <SectionHeader level={2} id="prj-tasks" className={s.head}
          title={say("p.sec.tasks")} />
        {m.tasks.length === 0 ? (
          <div className={s.pad}>
            <Empty compact title={say("p.tasksNone")} />
          </div>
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
                  <StatusChip tone={t.done ? "positive" : late
                    ? "critical" : "info"}>
                    {say(t.done ? "p.task.done" : late ? "p.task.overdue"
                      : "p.task.open")}</StatusChip>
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
        {act && <div className={s.pad}><AddTask project={pj}
          people={people} /></div>}
      </Card>
      <Card as="section" labelledBy="prj-bill" pad="md" container>
        <SectionHeader level={2} id="prj-bill" title={say("p.sec.billing")} />
        {pj.billingProjectId === null ? (
          <p className={s.quiet}>{say("p.billingNone")}</p>
        ) : (
          <div className={s.bar}>
            <a className={`${b.btn} ${b.secondary}`} href={hrefOf("billing",
              "project", pj.billingProjectId, monthOf(today))}>
              {say("p.billingLink")}</a>
          </div>
        )}
      </Card>
    </div>
  );
}
