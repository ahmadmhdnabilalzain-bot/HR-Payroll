import { useEffect, useId, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { DateClash } from "../intel/ops/DateClash";
import { nextTaskId, type TaskLink } from "../demo/tasks-state";
import { personFor } from "../demo/time-off";
import { dayText } from "../people/words";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { useTimeData, useWho } from "../time/shared";
import { tasksOf, type PersonToday, type TaskView } from "./model";
import {
  deadlineText,
  dueOf,
  ItemLink,
  linkHref,
  linkWords,
  PhaseStatus,
  PresenceStatus,
  shiftWords,
} from "./parts";
import s from "./ops.module.css";
import { seatOf } from "../nav/seats";

/** Where one task opens: the company list for managers, else mine. */
export function taskHref(role: string, id: string): string {
  return role === "employee" || role === "it" ? hrefOf("me", "tasks", id)
    : hrefOf("time-off", "tasks", id);
}

/** Mark done or reopen, with undo in the toast. */
export function DoneButton(p: { task: TaskView }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const on = data.people.asOf;
  if (p.task.phase === "done") {
    const here = state.tasksDone.includes(p.task.id);
    return here ? (
      <button type="button" className={`${b.btn} ${b.quiet} ${s.btn}`}
        onClick={() => dispatch({ type: "task-reopen", id: p.task.id })}>
        Reopen</button>
    ) : null;
  }
  return (
    <button type="button" className={`${b.btn} ${b.secondary} ${s.btn}`}
      onClick={() => {
        dispatch({ type: "task-mark-done", id: p.task.id, by: me, on });
        toast.show(`Marked done: ${p.task.title}`, () =>
          dispatch({ type: "task-reopen", id: p.task.id }));
      }}>Mark done</button>
  );
}

/** One task: status, due date, who gave it, its goal, and comments. */
export function TaskDetail(p: { task: TaskView }) {
  const { data, state, dispatch } = useDemo();
  const who = useWho();
  const t = useTimeData();
  const [text, setText] = useState("");
  const id = useId();
  const x = p.task;
  const me = personFor(data, state.role);
  const notes = state.taskComments.filter((c) => c.taskId === x.id);
  const goal = linkHref(seatOf(state), x.linkedTo);
  const goalTitle = data.team.goals().find((g) =>
    g.id === x.linkedTo?.id)?.title;
  const words = linkWords(x.linkedTo) ?? (goalTitle === undefined ? null
    : `Goal: ${goalTitle}`);
  return (
    <div className={s.drawer}>
      <p className={`${s.itemEnd} ${s.start}`}>
        <PhaseStatus phase={x.phase} />
        <span className={s.muted}>{deadlineText(x, t.asOf, who.lang)}
        </span>
      </p>
      <p className={s.muted}>For {who.name(x.assigneeId)}. Given by{" "}
        {who.name(x.assignerId)}, {who.jobOf(x.assignerId)}.</p>
      {words !== null && (goal === null ? <p>{words}</p>
        : <p><a className={s.link} href={goal}>{words}</a></p>)}
      {x.note !== "" && <p>{x.note}</p>}
      <div className={s.actions}><DoneButton task={x} /></div>
      <section className={s.section} aria-labelledby={`${id}-c`}>
        <h3 id={`${id}-c`} className={s.h2}>Comments</h3>
        {notes.length === 0 ? <p className={s.muted}>No comments yet.</p>
          : (
            <ul className={s.thread}>
              {notes.map((c) => (
                <li key={c.id}><strong>{who.name(c.byId)}</strong>{" "}
                  <span className={s.muted}>{dayText(c.on, who.lang)}</span>
                  <br />{c.text}</li>
              ))}
            </ul>
          )}
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() === "") return;
          dispatch({ type: "task-comment", taskId: x.id, byId: me,
            on: data.people.asOf, text: text.trim() });
          setText("");
        }}>
          <label htmlFor={`${id}-t`}>Add a comment</label>
          <textarea id={`${id}-t`} rows={2} value={text}
            onChange={(e) => setText(e.target.value)} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.secondary} ` +
              s.btn}>Comment</button>
          </div>
        </form>
      </section>
    </div>
  );
}

/** One task in a side sheet (the record a task link opens). */
export function TaskSheet(p: { id: string | undefined; back: string;
  /** Whose tasks the viewer may open: a link to anyone else's fails. */
  allowed: Set<string> }) {
  const t = useTimeData();
  const { state } = useDemo();
  const task = p.id === undefined ? undefined
    : tasksOf(t, state, p.allowed).find((x) => x.id === p.id);
  return (
    <Sheet open={task !== undefined} title={task?.title ?? ""}
      onClose={() => { location.hash = p.back; }}>
      {task !== undefined && <TaskDetail task={task} />}
    </Sheet>
  );
}

/** A person's day: status, shift, tasks (each opens), next deadline. */
export function PersonSheet(p: { row: PersonToday | undefined;
  back: string; onAssign(id: string): void }) {
  const who = useWho();
  const t = useTimeData();
  const { state } = useDemo();
  const r = p.row;
  return (
    <Sheet open={r !== undefined} title={r === undefined ? ""
      : who.name(r.id)} onClose={() => { location.hash = p.back; }}>
      {r !== undefined && (
        <div className={s.drawer}>
          <p className={s.muted}>{who.jobOf(r.id)}</p>
          <p className={`${s.itemEnd} ${s.start}`}>
            <PresenceStatus presence={r.presence} />
            {r.clockIn !== null && <span className={s.muted}>
              In at {r.clockIn}</span>}
            {r.shift !== null && <span className={s.muted}>
              {shiftWords(r.shift)}</span>}
          </p>
          <p><strong>Next deadline:</strong>{" "}
            {r.next === null ? "Nothing open" : `${r.next.title}, ` +
              dueOf(r.next, t.asOf).toLowerCase()}</p>
          <ul className={s.list}>
            {r.tasks.map((x) => (
              <li key={x.id} className={s.item}>
                <span className={s.itemMain}>
                  <ItemLink type="task" id={x.id}
                    href={taskHref(state.role, x.id)}>{x.title}</ItemLink>
                  <span className={s.muted}>{dueOf(x, t.asOf)}</span>
                </span>
                <span className={s.itemEnd}>
                  <PhaseStatus phase={x.phase} /></span>
              </li>
            ))}
          </ul>
          {r.id !== who.me && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary} ` +
                s.btn} onClick={() => p.onAssign(r.id)}>
                Give a task</button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

/**
 * Give someone a task: who, what, by when, and the goal it serves.
 * In-app only: it lands in their Home "To do" and notifications.
 */
export function AssignSheet(p: { open: boolean; onClose(): void;
  people: string[]; assignee?: string | undefined;
  /** Prefilled title, link and a callback (the item pages). */
  title?: string | undefined; linkedTo?: TaskLink | null;
  onGiven?(taskId: string, to: string, title: string): void }) {
  const { data, state, dispatch } = useDemo();
  const who = useWho();
  const toast = useToast();
  const me = personFor(data, state.role);
  const asOf = data.people.asOf;
  const choices = p.people.filter((id) => id !== me);
  const [to, setTo] = useState(p.assignee ?? choices[0] ?? "");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(asOf);
  const [goal, setGoal] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ids = { to: useId(), title: useId(), due: useId(), goal: useId(),
    note: useId() };
  useEffect(() => {
    if (p.open) {
      setTo(p.assignee ?? choices[0] ?? "");
      setTitle(p.title ?? "");
      setDue(asOf);
      setGoal("");
      setNote("");
      setError(null);
    }
    // Reset each time the sheet opens, for the person it opens for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.open, p.assignee]);
  const dept = data.people.person(to)?.departmentId ?? "";
  const goals = data.team.goals().filter((g) => g.kind === "department" &&
    g.departmentId === dept);
  const send = (): void => {
    if (title.trim() === "") return setError("Write what the task is.");
    if (due < asOf) return setError("Pick today or a later day.");
    const g = goals.find((x) => x.id === goal);
    const id = nextTaskId(state);
    dispatch({ type: "task-assign", draft: { title: title.trim(),
      assigneeId: to, assignerId: me, dueDate: due,
      linkedTo: g === undefined ? p.linkedTo ?? null
        : { type: "goal", id: g.id },
      createdBy: me, createdOn: asOf, note: note.trim() } });
    p.onGiven?.(id, to, title.trim());
    p.onClose();
    toast.show(`Task given to ${who.name(to)}. It is on their To do.`,
      () => dispatch({ type: "task-unassign", id }));
  };
  return (
    <Sheet open={p.open} title="Give a task" onClose={p.onClose}>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        send();
      }}>
        <label htmlFor={ids.to}>For</label>
        <select id={ids.to} value={to} onChange={(e) =>
          setTo(e.target.value)}>
          {choices.map((id) => <option key={id} value={id}>
            {who.name(id)}, {who.jobOf(id)}</option>)}
        </select>
        <label htmlFor={ids.title}>Task</label>
        <input id={ids.title} value={title} maxLength={120}
          onChange={(e) => setTitle(e.target.value)} />
        <label htmlFor={ids.due}>Due</label>
        <input id={ids.due} type="date" value={due} min={asOf}
          onChange={(e) => setDue(e.target.value)} />
        <DateClash date={due} kind="deadline" who={[to]} />
        <label htmlFor={ids.goal}>Goal it serves</label>
        <select id={ids.goal} value={goal} onChange={(e) =>
          setGoal(e.target.value)}>
          <option value="">None</option>
          {goals.map((g) => <option key={g.id} value={g.id}>{g.title}
          </option>)}
        </select>
        <label htmlFor={ids.note}>Note</label>
        <textarea id={ids.note} rows={2} value={note}
          onChange={(e) => setNote(e.target.value)} />
        {error !== null && <p className={s.muted} role="alert">{error}</p>}
        <p className={s.muted}>They see it on Home under To do, and get a
          notification. Nothing is emailed.</p>
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary} ${s.btn}`}>
            Give the task</button>
          <button type="button" className={`${b.btn} ${b.quiet} ${s.btn}`}
            onClick={p.onClose}>Cancel</button>
        </div>
      </form>
    </Sheet>
  );
}
