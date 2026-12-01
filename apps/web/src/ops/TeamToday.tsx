import { useState } from "react";
import { useClockOverlay } from "../clock/overlay";
import { waitingList } from "../demo/approvals";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import { dayText } from "../people/words";
import b from "../ui/button.module.css";
import { FilterList } from "../ui/templates";
import { useTimeData, useWho } from "../time/shared";
import { daysFrom } from "../tasks/model";
import { tasksOf, teamToday, type PersonToday } from "./model";
import {
  deadlineText,
  dueOf,
  ItemLink,
  PhaseStatus,
  PresenceStatus,
  shiftWords,
  Strip,
} from "./parts";
import {
  AssignSheet,
  PersonSheet,
  TaskSheet,
  taskHref,
} from "./TaskParts";
import s from "./ops.module.css";

/** A department picker: the teams the viewer may see. */
export function useDepts(ids: string[]) {
  const { t: tr } = useLocale();
  const { data } = useDemo();
  const who = useWho();
  const [dept, setDept] = useState("all");
  const of = (id: string) => data.people.person(id)?.departmentId ?? "";
  const list = data.people.departments().filter((d) =>
    ids.some((id) => of(id) === d.id));
  const picker = list.length < 2 ? null : (
    <label className={s.filters}>
      <span className="visually-hidden">
        {tr("swOkrOps.opsDepartment")}</span>
      <select value={dept} aria-label={tr("swOkrOps.opsDepartment")}
        onChange={(e) => setDept(e.target.value)}>
        <option value="all">{tr("swOkrOps.opsTeamAllDepts")}</option>
        {list.map((d) => <option key={d.id} value={d.id}>
          {d.name[who.lang]}</option>)}
      </select>
    </label>
  );
  return { dept, setDept, picker, keep: (id: string) => dept === "all" ||
    of(id) === dept };
}

/**
 * Team today (bb4): what everyone is doing today. Four boxes at the
 * top (now, out, deadlines this week, waiting on me), the department
 * roll-up, then one row per person, overdue first, with the next
 * deadline; a row opens the person's day. HR and the GM see every
 * department; a manager sees their team.
 */
export function TeamToday(p: { rest: string[] }) {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const { data, state } = useDemo();
  const [assign, setAssign] = useState<{ to?: string } | null>(null);
  const clock = useClockOverlay();
  const all = teamToday(t, state, who.visible, clock.live);
  const d = useDepts(all.map((r) => r.id));
  const rows = all.filter((r) => d.keep(r.id));
  const back = hrefOf("time-off", "team-today");
  const open = rows.find((r) => r.id === p.rest[1]);
  const sunday = (() => {
    const n = (new Date(`${t.asOf}T00:00:00Z`).getUTCDay() + 6) % 7;
    return 6 - n;
  })();
  const tasks = rows.flatMap((r) => r.tasks);
  const week = tasks.filter((x) => x.phase !== "done" &&
    daysFrom(t.asOf, x.dueDate) <= sunday);
  const inNow = rows.filter((r) => r.presence === "present" ||
    r.presence === "late").length;
  const late = rows.filter((r) => r.presence === "late");
  const absent = rows.filter((r) => r.presence === "absent");
  const tomorrow = rows.filter((r) => {
    const row = t.schedule.rows.find((x) => x.employeeId === r.id);
    const c = row?.cells.find((x) => daysFrom(t.asOf, x.date) === 1);
    return c?.kind === "leave";
  });
  const out = rows.filter((r) => r.presence === "leave");
  const waiting = waitingList(data, state).length;
  const big = state.role === "hr" || state.role === "gm";
  const names = (xs: PersonToday[]) => xs.length === 0
    ? tr("swOkrOps.opsNoOne")
    : xs.map((x) => who.name(x.id)).join(", ");
  const roll = data.people.departments().map((dep) => {
    const mine = all.filter((r) => data.people.person(r.id)
      ?.departmentId === dep.id);
    return { id: dep.id, name: dep.name[who.lang], people: mine.length,
      inNow: mine.filter((r) => r.presence === "present" ||
        r.presence === "late").length,
      overdue: mine.reduce((n, r) => n + r.overdue, 0),
      dueToday: mine.reduce((n, r) => n + r.dueToday, 0) };
  }).filter((x) => x.people > 0);
  return (
    <>
      <FilterList title={tr("swOkrOps.opsTeamTitle")}
        lede={tr("swOkrOps.opsTeamLede", { day: dayText(t.asOf, who.lang) })}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary} ` +
            s.btn} onClick={() => setAssign({})}>
            {tr("swOkrOps.opsGiveTask")}</button>
        )}
        meta={(
          <div className={s.section}>
            <Strip label={tr("swOkrOps.opsTeamGlance")} items={[
              { label: tr("swOkrOps.opsTeamHeadcount"), value: rows.length },
              { label: tr("swOkrOps.opsTeamAttendance"),
                value: rows.length === 0 ? "0%"
                : `${Math.round(inNow * 100 / rows.length)}%` },
              ...(big ? [{ label: tr("swOkrOps.opsTeamOpenPos"),
                value: data.team.overview().openVacancies }] : []),
              { label: tr("swOkrOps.opsTeamOverdueTasks"),
                value: rows.reduce((n, r) =>
                n + r.overdue, 0), tone: "stop" as const },
              { label: tr("swOkrOps.opsTeamDueWeek"), value: week.length },
            ]} />
            <div className={s.four}>
              <div className={s.team}>
                <div className={s.teamHead}>
                  <span>{tr("swOkrOps.opsTeamNow")}</span></div>
                <p>{tr("swOkrOps.opsTeamNowCounts", { in: inNow,
                  late: late.length, absent: absent.length })}</p>
                <p className={s.muted}>{tr("swOkrOps.opsTeamLateAbsent",
                  { late: names(late), absent: names(absent) })}</p>
              </div>
              <div className={s.team}>
                <div className={s.teamHead}>
                  <span>{tr("swOkrOps.opsTeamOut")}</span></div>
                <p className={s.muted}>{tr("swOkrOps.opsTeamOutLine",
                  { today: names(out), tomorrow: names(tomorrow) })}</p>
              </div>
              <div className={s.team}>
                <div className={s.teamHead}>
                  <span>{tr("swOkrOps.opsTeamDeadlines")}</span>
                  <span className={s.muted}>{week.length}</span></div>
                <ul className={s.people}>
                  {week.slice(0, 4).map((x) => (
                    <li key={x.id} className={s.person}>
                      <ItemLink type="task" id={x.id}
                        href={taskHref(state.role, x.id)}>{x.title}
                      </ItemLink>
                      <PhaseStatus phase={x.phase} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className={s.team}>
                <div className={s.teamHead}>
                  <span>{tr("swOkrOps.opsTeamWaitingMe")}</span>
                  <span className={s.muted}>{waiting}</span></div>
                <p className={s.muted}>
                  {waiting === 0 ? tr("swOkrOps.opsTeamNoDecisions") : (
                    <a className={s.link} href={hrefOf("home")}>
                      {tr("swOkrOps.opsTeamDecideHome")}</a>)}
                </p>
              </div>
            </div>
            {roll.length > 1 && (
              <div className={s.teams}
                aria-label={tr("swOkrOps.opsTeamByDept")}>
                {roll.map((x) => (
                  <button key={x.id} type="button"
                    className={`${s.team} ${s.deptBtn}`}
                    aria-pressed={d.dept === x.id}
                    onClick={() => d.setDept(d.dept === x.id ? "all"
                      : x.id)}>
                    <span className={s.teamHead}><span>{x.name}</span>
                      <span className={s.muted}>
                        {tr("swOkrOps.opsTeamInOf",
                          { in: x.inNow, total: x.people })}</span></span>
                    <span className={s.muted}>
                      {tr("swOkrOps.opsTeamOverdueDue",
                        { overdue: x.overdue, today: x.dueToday })}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        filters={d.picker}
        rows={rows} rowKey={(r) => r.id}
        searchText={(r) => `${who.name(r.id)} ${who.jobOf(r.id)} ` +
          r.tasks.map((x) => x.title).join(" ")}
        avatar={(r) => ({ id: r.id, name: who.name(r.id) })}
        segments={[
          { id: "all", label: tr("swOkrOps.opsTeamEveryone"),
            match: () => true },
          { id: "overdue", label: tr("swOkrOps.opsOverdue"),
            match: (r) => r.overdue > 0 },
          { id: "today", label: tr("swOkrOps.opsDueToday"),
            match: (r) => r.dueToday > 0 },
          { id: "out", label: tr("swOkrOps.opsTeamNotIn"),
            match: (r) => r.presence ===
            "absent" || r.presence === "leave" },
        ]}
        columns={[
          { key: "n", label: tr("swOkrOps.opsTeamPerson"), render: (r) => (
            <a className={s.link} href={hrefOf("time-off", "team-today",
              r.id)}>{who.name(r.id)}</a>) },
          { key: "s", label: tr("swOkrOps.opsStatus"), render: (r) => (
            <PresenceStatus presence={r.presence} />) },
          { key: "h", label: tr("swOkrOps.opsTeamShift"), render: (r) =>
            r.shift === null ? "–" : shiftWords(r.shift, tr) },
          { key: "t", label: tr("swOkrOps.opsTeamOpenTasks"), end: true,
            render: (r) =>
            String(r.tasks.filter((x) => x.phase !== "done").length) },
          { key: "x", label: tr("swOkrOps.opsTeamNextDeadline"),
            render: (r) => r.next === null
            ? tr("swOkrOps.opsTaskNothingOpen") : (
              <span className={s.itemMain}>
                <ItemLink type="task" id={r.next.id}
                  href={taskHref(state.role, r.next.id)}>{r.next.title}
                </ItemLink>
                <span className={`${s.itemEnd} ${s.start}`}>
                  <PhaseStatus phase={r.next.phase} />
                  {r.next.phase !== "due-today" && (
                    <span className={s.muted}>{dueOf(r.next, t.asOf)}</span>)}
                </span>
              </span>) },
        ]}
        empty={tr("swOkrOps.opsTeamEmpty")} />
      <PersonSheet row={open} back={back}
        onAssign={(id) => setAssign({ to: id })} />
      <AssignSheet open={assign !== null} onClose={() => setAssign(null)}
        people={all.map((r) => r.id)} assignee={assign?.to} />
    </>
  );
}

/**
 * Tasks (bb4): every task for the people the viewer may see, overdue
 * first, with the deadline; Give a task; a row opens the task.
 */
export function Tasks(p: { rest: string[] }) {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const { state } = useDemo();
  const [assign, setAssign] = useState(false);
  const rows0 = tasksOf(t, state, who.visible);
  const d = useDepts([...who.visible]);
  const rows = rows0.filter((x) => d.keep(x.assigneeId));
  return (
    <>
      <FilterList title={tr("swOkrOps.opsTasks")}
        lede={tr("swOkrOps.opsTasksLede")}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary} ` +
            s.btn} onClick={() => setAssign(true)}>
            {tr("swOkrOps.opsGiveTask")}</button>
        )}
        filters={d.picker}
        rows={rows} rowKey={(x) => x.id}
        searchText={(x) => `${x.title} ${who.name(x.assigneeId)}`}
        segments={[
          { id: "open", label: tr("swOkrOps.opsOpen"),
            match: (x) => x.phase !== "done" },
          { id: "overdue", label: tr("swOkrOps.opsOverdue"), match: (x) =>
            x.phase === "overdue" },
          { id: "today", label: tr("swOkrOps.opsDueToday"), match: (x) =>
            x.phase === "due-today" },
          { id: "done", label: tr("swOkrOps.opsDone"),
            match: (x) => x.phase === "done" },
        ]}
        columns={[
          { key: "t", label: tr("swOkrOps.opsTask"), render: (x) => (
            <ItemLink type="task" id={x.id}
              href={taskHref(state.role, x.id)}>{x.title}</ItemLink>) },
          { key: "p", label: tr("swOkrOps.opsFor"),
            render: (x) => who.name(x.assigneeId) },
          { key: "s", label: tr("swOkrOps.opsStatus"), render: (x) => (
            <PhaseStatus phase={x.phase} />) },
          { key: "d", label: tr("swOkrOps.opsDeadline"), render: (x) =>
            deadlineText(x, t.asOf, who.lang, tr) },
        ]}
        empty={tr("swOkrOps.opsTasksEmpty")} />
      <TaskSheet id={p.rest[1]} back={hrefOf("time-off", "tasks")}
        allowed={who.visible} />
      <AssignSheet open={assign} onClose={() => setAssign(false)}
        people={t.activeToday.filter((id) => who.visible.has(id))} />
    </>
  );
}
