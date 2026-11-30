import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { useDesk, type DeskCtx } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { briefDoc } from "./doc";
import { absencesOf, IDEA, visibleAbsences, type Absence, type CoverTask }
  from "./model";

/**
 * `#/desk/cover`: who is away now or soon, what they leave open, and a
 * proposed colleague for each task. "Book the cover" makes one task per
 * open task for the colleague, with the brief in its note; nothing
 * changes the person's own tasks. A line manager sees their own team,
 * HR everyone; IT and employees none.
 */
export function Cover(p: { rest: string[] }) {
  const c = useDesk();
  const { state } = useDemo();
  const all = visibleAbsences(c, absencesOf(c, state));
  const [key] = p.rest;
  const shown = key === undefined ? all : all.filter((a) => a.key === key);
  const day = (iso: string): string => formatDate(iso, "en");
  return (
    <Page id="cover" title="Cover while away"
      state={{ word: all.length === 0 ? "No one away"
        : `${String(all.length)} away` }}
      lede="Who is away now or in the next month, what they leave open,
        and who could hold each task. You book it; nothing moves by
        itself."
      {...(key === undefined ? {} : { back: { label: "Cover while away",
        href: hrefOf("desk", "cover") } })}>
      <Strip items={[["Away now or soon", all.length],
        ["Tasks needing cover", all.reduce((n, a) => n + a.open, 0)],
        ["Cover booked", all.reduce((n, a) => n + a.tasks.filter((t) =>
          t.bookedTaskId !== null).length, 0)]]} />
      {shown.length === 0 ? (
        <p className={s.muted}>No one in your view is away in the next
          month with open work.</p>
      ) : (
        <ul className={s.list} aria-label="Absences">
          {shown.map((a) => <Card key={a.key} a={a} c={c} day={day} />)}
        </ul>)}
      <Basis>Read from: booked leave and leave waiting for a decision,
        open tasks, departments and roles. A colleague is proposed only
        if they are in for the whole span; no message or document is
        read, and no person is scored.</Basis>
    </Page>
  );
}

function Card(p: { a: Absence; c: DeskCtx; day(iso: string): string }) {
  const { a, c } = p;
  const act = useDo();
  const can = !c.viewer.readOnly && a.state === "booked";
  const todo = a.tasks.filter((t) => t.backupId !== null &&
    t.bookedTaskId === null && !t.waived);
  const book = (): void => act.bookMany(todo.map((t) => ({
    t: { title: `Cover for ${c.name(a.employeeId)}: ${t.task.title}`,
      assigneeId: t.backupId!, dueDate: t.task.dueDate < a.from ? a.from
        : t.task.dueDate, note: `${c.name(a.employeeId)} is away ` +
        `${p.day(a.from)} to ${p.day(a.to)}. ${t.task.note}`.trim() },
    f: { idea: IDEA, kind: "cover-book", ref: a.key,
      data: { sourceId: t.task.id } } })),
  `Cover booked for ${String(todo.length)} ${todo.length === 1
    ? "task" : "tasks"}.`);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("cover", a.key))}>
            {c.name(a.employeeId)}</a></h2>
        <Pill strong={a.state === "booked"}>
          {a.state === "booked" ? "Leave booked"
            : "Leave waiting for a decision"}</Pill>
      </div>
      <p className={s.meta}>Away {p.day(a.from)} to {p.day(a.to)}, back{" "}
        {p.day(a.backOn)}. {a.tasks.length === 0 ? "No open tasks."
          : `${String(a.tasks.length)} open ${a.tasks.length === 1
            ? "task" : "tasks"}.`}</p>
      {a.tasks.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Task</th><th>Due</th><th>Proposed cover</th>
              <th>Status</th></tr></thead>
            <tbody>
              {a.tasks.map((t) => <TaskRow key={t.task.id} t={t} a={a}
                c={c} day={p.day} />)}
            </tbody>
          </table>
        </div>)}
      <div className={s.actions}>
        {can && todo.length > 0 && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={book}>
            Book cover for {todo.length} {todo.length === 1 ? "task"
              : "tasks"}</button>)}
        {a.state === "waiting" && (
          <span className={s.meta}>Cover can be booked once the leave is
            decided.</span>)}
        <DownloadDoc filename={`cover-brief-${a.key}`}
          doc={() => briefDoc(c, a)} />
      </div>
    </li>
  );
}

function TaskRow(p: { t: CoverTask; a: Absence; c: DeskCtx;
  day(iso: string): string }) {
  const act = useDo();
  const { t, a, c } = p;
  const status = t.bookedTaskId !== null ? "Cover booked"
    : t.waived ? "Declined" : t.backupId === null ? "No one free"
      : "Proposed";
  const can = !c.viewer.readOnly && t.bookedTaskId === null &&
    !t.waived;
  return (
    <tr>
      <td>{t.task.title}</td>
      <td>{p.day(t.task.dueDate)}
        <span className={s.meta}> {t.when === "before"
          ? "Before they go" : "While away"}</span></td>
      <td>{t.backupId === null ? "Nobody is free"
        : c.name(t.backupId)}
      <span className={s.meta}> {t.basis}</span></td>
      <td>{status}
        {can && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act.log({ idea: IDEA, kind: "cover-waive",
              ref: a.key, data: { sourceId: t.task.id } },
            "Cover declined for this task.")}>Decline</button>)}</td>
    </tr>
  );
}
