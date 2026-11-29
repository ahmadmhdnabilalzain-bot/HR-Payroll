import { useState } from "react";
import { useClockOverlay } from "../clock/overlay";
import { waitingList } from "../demo/approvals";
import { hrefOf } from "../demo/route";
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
  const { data } = useDemo();
  const who = useWho();
  const [dept, setDept] = useState("all");
  const of = (id: string) => data.people.person(id)?.departmentId ?? "";
  const list = data.people.departments().filter((d) =>
    ids.some((id) => of(id) === d.id));
  const picker = list.length < 2 ? null : (
    <label className={s.filters}>
      <span className="visually-hidden">Department</span>
      <select value={dept} aria-label="Department"
        onChange={(e) => setDept(e.target.value)}>
        <option value="all">All departments</option>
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
  const names = (xs: PersonToday[]) => xs.length === 0 ? "No one"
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
      <FilterList title="Team today"
        lede={`${dayText(t.asOf, who.lang)}. What everyone is doing ` +
          "today, and by when."}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary} ` +
            s.btn} onClick={() => setAssign({})}>Give a task</button>
        )}
        meta={(
          <div className={s.section}>
            <Strip label="At a glance" items={[
              { label: "Headcount", value: rows.length },
              { label: "Attendance", value: rows.length === 0 ? "0%"
                : `${Math.round(inNow * 100 / rows.length)}%` },
              ...(big ? [{ label: "Open positions",
                value: data.team.overview().openVacancies }] : []),
              { label: "Overdue tasks", value: rows.reduce((n, r) =>
                n + r.overdue, 0), tone: "stop" as const },
              { label: "Due this week", value: week.length },
            ]} />
            <div className={s.four}>
              <div className={s.team}>
                <div className={s.teamHead}><span>Now</span></div>
                <p>{inNow} in, {late.length} late, {absent.length} absent
                </p>
                <p className={s.muted}>Late: {names(late)}. Absent:{" "}
                  {names(absent)}.</p>
              </div>
              <div className={s.team}>
                <div className={s.teamHead}>
                  <span>Out today and tomorrow</span></div>
                <p className={s.muted}>Today: {names(out)}. Tomorrow:{" "}
                  {names(tomorrow)}.</p>
              </div>
              <div className={s.team}>
                <div className={s.teamHead}>
                  <span>Deadlines this week</span>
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
                  <span>Waiting on me</span>
                  <span className={s.muted}>{waiting}</span></div>
                <p className={s.muted}>
                  {waiting === 0 ? "No decisions waiting." : (
                    <a className={s.link} href={hrefOf("home")}>
                      Decide on Home</a>)}
                </p>
              </div>
            </div>
            {roll.length > 1 && (
              <div className={s.teams} aria-label="By department">
                {roll.map((x) => (
                  <button key={x.id} type="button"
                    className={`${s.team} ${s.deptBtn}`}
                    aria-pressed={d.dept === x.id}
                    onClick={() => d.setDept(d.dept === x.id ? "all"
                      : x.id)}>
                    <span className={s.teamHead}><span>{x.name}</span>
                      <span className={s.muted}>{x.inNow} of {x.people} in
                      </span></span>
                    <span className={s.muted}>{x.overdue} overdue,{" "}
                      {x.dueToday} due today</span>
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
          { id: "all", label: "Everyone", match: () => true },
          { id: "overdue", label: "Overdue", match: (r) => r.overdue > 0 },
          { id: "today", label: "Due today", match: (r) => r.dueToday > 0 },
          { id: "out", label: "Not in", match: (r) => r.presence ===
            "absent" || r.presence === "leave" },
        ]}
        columns={[
          { key: "n", label: "Person", render: (r) => (
            <a className={s.link} href={hrefOf("time-off", "team-today",
              r.id)}>{who.name(r.id)}</a>) },
          { key: "s", label: "Status", render: (r) => (
            <PresenceStatus presence={r.presence} />) },
          { key: "h", label: "Shift", render: (r) => r.shift === null ? "–"
            : shiftWords(r.shift) },
          { key: "t", label: "Open tasks", end: true, render: (r) =>
            String(r.tasks.filter((x) => x.phase !== "done").length) },
          { key: "x", label: "Next deadline", render: (r) => r.next === null
            ? "Nothing open" : (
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
        empty="No one to show. Pick another filter or clear the search." />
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
  const t = useTimeData();
  const who = useWho();
  const { state } = useDemo();
  const [assign, setAssign] = useState(false);
  const rows0 = tasksOf(t, state, who.visible);
  const d = useDepts([...who.visible]);
  const rows = rows0.filter((x) => d.keep(x.assigneeId));
  return (
    <>
      <FilterList title="Tasks"
        lede={"Everyone's tasks, overdue first. A task given here lands " +
          "in the person's To do on Home."}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary} ` +
            s.btn} onClick={() => setAssign(true)}>Give a task</button>
        )}
        filters={d.picker}
        rows={rows} rowKey={(x) => x.id}
        searchText={(x) => `${x.title} ${who.name(x.assigneeId)}`}
        segments={[
          { id: "open", label: "Open", match: (x) => x.phase !== "done" },
          { id: "overdue", label: "Overdue", match: (x) =>
            x.phase === "overdue" },
          { id: "today", label: "Due today", match: (x) =>
            x.phase === "due-today" },
          { id: "done", label: "Done", match: (x) => x.phase === "done" },
        ]}
        columns={[
          { key: "t", label: "Task", render: (x) => (
            <ItemLink type="task" id={x.id}
              href={taskHref(state.role, x.id)}>{x.title}</ItemLink>) },
          { key: "p", label: "For", render: (x) => who.name(x.assigneeId) },
          { key: "s", label: "Status", render: (x) => (
            <PhaseStatus phase={x.phase} />) },
          { key: "d", label: "Deadline", render: (x) =>
            deadlineText(x, t.asOf, who.lang) },
        ]}
        empty="No tasks here. Pick another filter or clear the search." />
      <TaskSheet id={p.rest[1]} back={hrefOf("time-off", "tasks")}
        allowed={who.visible} />
      <AssignSheet open={assign} onClose={() => setAssign(false)}
        people={t.activeToday.filter((id) => who.visible.has(id))} />
    </>
  );
}
