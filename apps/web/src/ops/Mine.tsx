import { useId, useState } from "react";
import type { ScheduleCellRow } from "../demo/data/time-types";
import { hrefOf } from "../demo/route";
import { LinkItem } from "../ui/RowLink";
import { useDemo } from "../demo/state";
import { nextSwapId } from "../demo/tasks-state";
import { dayText, rangeText } from "../people/words";
import b from "../ui/button.module.css";
import { FilterList, PageHead, Sheet, StatusPill } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { useTimeData, useWho } from "../time/shared";
import {
  mondayOf,
  scheduleRows,
  swappable,
  swapsOf,
  tasksOf,
  weekPublished,
} from "./model";
import {
  deadlineText,
  dueOf,
  hrefIfOpen,
  ItemLink,
  PhaseStatus,
  ShiftPill,
  shiftWords,
} from "./parts";
import { swapLine } from "./Schedules";
import { DoneButton, TaskSheet } from "./TaskParts";
import s from "./ops.module.css";

/** Ask to swap a shift with a colleague: it goes to your manager. */
function SwapSheet(p: { cell: ScheduleCellRow | null; onClose(): void }) {
  const t = useTimeData();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const ids = { to: useId(), kind: useId(), why: useId() };
  const me = who.me;
  const mine = data.people.person(me);
  const rows = scheduleRows(t, state);
  const mates = rows.filter((r) => r.employeeId !== me &&
    r.departmentId === mine?.departmentId &&
    data.people.person(r.employeeId)?.branch.en === mine?.branch.en);
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<"swap" | "cover">("swap");
  const [why, setWhy] = useState("");
  const c = p.cell;
  const pick = to !== "" ? to : mates[0]?.employeeId ?? "";
  const theirs = rows.find((r) => r.employeeId === pick)?.cells
    .find((x) => x.date === c?.date);
  const send = (): void => {
    if (c === null || pick === "") return;
    const id = nextSwapId(state);
    dispatch({ type: "swap-ask", draft: { kind, fromId: me, toId: pick,
      date: c.date, deciderId: who.approverOf(me), reason: why.trim(),
      on: data.people.asOf } });
    p.onClose();
    toast.show(`Sent to ${who.name(who.approverOf(me))} to decide.`, () =>
      dispatch({ type: "swap-ask-undo", id }));
  };
  return (
    <Sheet open={c !== null} title="Ask for a swap" onClose={p.onClose}>
      {c !== null && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          send();
        }}>
          <p>{dayText(c.date, who.lang)}: {shiftWords(c)}</p>
          <label htmlFor={ids.kind}>What you need</label>
          <select id={ids.kind} value={kind} onChange={(e) =>
            setKind(e.target.value === "cover" ? "cover" : "swap")}>
            <option value="swap">Swap days with a colleague</option>
            <option value="cover">A colleague covers my shift</option>
          </select>
          <label htmlFor={ids.to}>Colleague</label>
          <select id={ids.to} value={pick} onChange={(e) =>
            setTo(e.target.value)}>
            {mates.map((r) => <option key={r.employeeId}
              value={r.employeeId}>{who.name(r.employeeId)}</option>)}
          </select>
          {theirs !== undefined && (
            <p className={s.muted}>Their day: {shiftWords(theirs)}.</p>)}
          <label htmlFor={ids.why}>Reason</label>
          <textarea id={ids.why} rows={2} value={why}
            onChange={(e) => setWhy(e.target.value)} />
          <p className={s.muted}>{who.name(who.approverOf(me))} decides.
            Your schedule changes once it is agreed. Nothing is emailed.</p>
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary} ` +
              s.btn} disabled={pick === ""}>Send the request</button>
            <button type="button" className={`${b.btn} ${b.quiet} ${s.btn}`}
              onClick={p.onClose}>Cancel</button>
          </div>
        </form>
      )}
    </Sheet>
  );
}

/**
 * My schedule (bb4): this week and next, day by day, with today
 * marked. Tap a working day after today to ask for a swap or cover;
 * my requests and where they stand are under it.
 */
export function MySchedule() {
  const t = useTimeData();
  const who = useWho();
  const { state, dispatch } = useDemo();
  const [ask, setAsk] = useState<ScheduleCellRow | null>(null);
  // Days and swaps open My calendar where the role has one.
  const cal = hrefIfOpen(state.role, "me", "calendar") ?? undefined;
  const row = scheduleRows(t, state).find((r) => r.employeeId === who.me);
  const from = mondayOf(t.asOf);
  const weeks = t.schedule.weeks.filter((w) => w.from >= from).slice(0, 2);
  const mine = swapsOf(t, state).filter((x) => x.fromId === who.me ||
    x.toId === who.me);
  return (
    <div className={tpl.page}>
      <PageHead title="My schedule"
        state={row === undefined || weeks[0] === undefined
          ? { word: "No schedule" } : weekPublished(weeks[0], state)
            ? { word: "Published", tone: "success" } : { word: "Draft" }}
        lede={`${who.name(who.me)}. This week and next. Tap a working ` +
          "day to ask for a swap."} />
      {row === undefined ? <p className={s.muted}>No schedule for you yet.
      </p> : weeks.map((w) => (
        <section key={w.id} className={s.section}
          aria-labelledby={`${w.id}-t`}>
          <h2 id={`${w.id}-t`} className={`${s.h2} ${s.itemEnd} ${s.start}`}>
            {w.from === from ? "This week" : "Next week"},{" "}
            {rangeText(w.from, w.to, who.lang)}
            {weekPublished(w, state) ? <StatusPill tone="ok">Published
            </StatusPill> : <StatusPill tone="warn">Draft</StatusPill>}
          </h2>
          <ul className={s.list}>
            {row.cells.filter((c) => c.date >= w.from && c.date <= w.to)
              .map((c) => {
                const can = swappable(c, t.asOf);
                const body = (
                  <>
                    <span className={s.itemMain}>
                      <strong>{dayText(c.date, who.lang)}
                        {c.date === t.asOf ? ", today" : ""}</strong>
                      <span className={s.muted}>{shiftWords(c)}</span>
                    </span>
                    <span className={s.itemEnd}><ShiftPill cell={c} />
                    </span>
                  </>
                );
                // A day that cannot be swapped opens My calendar.
                return can ? (
                  <li key={c.date} data-today={c.date === t.asOf}>
                    <button type="button" data-row="day"
                      className={`${s.item} ${s.itemBtn}`}
                      aria-label={`${dayText(c.date, who.lang)}, ` +
                        `${shiftWords(c)}. Ask for a swap`}
                      onClick={() => setAsk(c)}>{body}</button>
                  </li>
                ) : (
                  <LinkItem key={c.date} className={s.item}
                    href={cal} data-today={c.date === t.asOf}>{body}
                  </LinkItem>
                );
              })}
          </ul>
        </section>
      ))}
      <section className={s.section} aria-labelledby="my-swaps">
        <h2 id="my-swaps" className={s.h2}>My swap requests</h2>
        {mine.length === 0 ? <p className={s.muted}>None yet.</p> : (
          <ul className={s.list}>
            {mine.map((x) => (
              <LinkItem key={x.id} className={s.item} href={cal}>
                <span className={s.itemMain}>
                  <strong>{swapLine(x, who.name, dayText(x.date,
                    who.lang))}</strong>
                  <span className={s.muted}>Decides:{" "}
                    {who.name(x.deciderId)}</span>
                </span>
                <span className={s.itemEnd}>
                  <StatusPill tone={x.state === "waiting" ? "warn"
                    : x.state === "accepted" ? "ok" : "neutral"}>
                    {x.state === "waiting" ? "Waiting" : x.state ===
                      "accepted" ? "Agreed" : "Declined"}</StatusPill>
                  {x.isNew && x.state === "waiting" && (
                    <button type="button" className={`${b.btn} ${b.quiet} `
                      + s.btn} onClick={() => dispatch({
                      type: "swap-ask-undo", id: x.id })}>Withdraw</button>
                  )}
                </span>
              </LinkItem>
            ))}
          </ul>
        )}
      </section>
      <SwapSheet cell={ask} onClose={() => setAsk(null)} />
    </div>
  );
}

/** My tasks (bb4): mine, overdue first; a row opens the task. */
export function MyTasks(p: { rest: string[] }) {
  const t = useTimeData();
  const who = useWho();
  const { state } = useDemo();
  const rows = tasksOf(t, state, new Set([who.me]));
  return (
    <>
      <FilterList title="My tasks"
        lede={"Your work, overdue first. Tasks given to you also show " +
          "on Home under To do."}
        rows={rows} rowKey={(x) => x.id}
        searchText={(x) => x.title}
        rowActions={(x) => <DoneButton task={x} />}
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
              href={hrefOf("me", "tasks", x.id)}>{x.title}</ItemLink>) },
          { key: "s", label: "Status", render: (x) => (
            <PhaseStatus phase={x.phase} />) },
          { key: "d", label: "Deadline", render: (x) =>
            deadlineText(x, t.asOf, who.lang) },
          { key: "g", label: "Given by", render: (x) =>
            x.assignerId === who.me ? "You" : who.name(x.assignerId) },
        ]}
        empty="Nothing here. Pick another filter." />
      <TaskSheet id={p.rest[1]} back={hrefOf("me", "tasks")}
        allowed={new Set([who.me])} />
    </>
  );
}
