import { useId, useState } from "react";
import { featureOn } from "../feature-switch/mirror";
import type { ScheduleCellRow } from "../demo/data/time-types";
import { hrefOf } from "../demo/route";
import { TASKS as PROJECT_TASKS } from "../projects/seed";
import { useLocale } from "../i18n/LocaleProvider";
import { LinkItem } from "../ui/RowLink";
import { useDemo } from "../demo/state";
import { nextSwapId } from "../demo/tasks-state";
import { dayText, rangeText } from "../people/words";
import b from "../ui/button.module.css";
import { FilterList, PageHead, Sheet } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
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
  hrefIfOpen,
  ItemLink,
  ShiftPill,
  shiftWords,
} from "./parts";
import { swapLine } from "./Schedules";
import { DoneButton, PhaseChip, TaskSheet } from "./TaskParts";
import { withProjectTasks } from "./project-tasks";
import s from "./ops.module.css";
import k from "./TaskParts.module.css";
import m from "./Mine.module.css";

/** Ask to swap a shift with a colleague: it goes to your manager. */
function SwapSheet(p: { cell: ScheduleCellRow | null; onClose(): void }) {
  const { t: tr } = useLocale();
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
    toast.show(tr("swOkrOps.opsSwapSent",
      { name: who.name(who.approverOf(me)) }), () =>
      dispatch({ type: "swap-ask-undo", id }));
  };
  return (
    <Sheet open={c !== null} title={tr("swOkrOps.opsSwapAsk")}
      onClose={p.onClose}>
      {c !== null && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          send();
        }}>
          <p>{dayText(c.date, who.lang)}: {shiftWords(c, tr)}</p>
          <label htmlFor={ids.kind}>{tr("swOkrOps.opsSwapNeed")}</label>
          <select id={ids.kind} value={kind} onChange={(e) =>
            setKind(e.target.value === "cover" ? "cover" : "swap")}>
            <option value="swap">{tr("swOkrOps.opsSwapKindSwap")}</option>
            <option value="cover">{tr("swOkrOps.opsSwapKindCover")}</option>
          </select>
          <label htmlFor={ids.to}>{tr("swOkrOps.opsSwapColleague")}</label>
          <select id={ids.to} value={pick} onChange={(e) =>
            setTo(e.target.value)}>
            {mates.map((r) => <option key={r.employeeId}
              value={r.employeeId}>{who.name(r.employeeId)}</option>)}
          </select>
          {theirs !== undefined && (
            <p className={s.muted}>{tr("swOkrOps.opsSwapTheirDay",
              { shift: shiftWords(theirs, tr) })}</p>)}
          <label htmlFor={ids.why}>{tr("swOkrOps.opsSwapReason")}</label>
          <textarea id={ids.why} rows={2} value={why}
            onChange={(e) => setWhy(e.target.value)} />
          <p className={s.muted}>{tr("swOkrOps.opsSwapNote",
            { name: who.name(who.approverOf(me)) })}</p>
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary} ` +
              s.btn} disabled={pick === ""}>
              {tr("swOkrOps.opsSwapSend")}</button>
            <button type="button" className={`${b.btn} ${b.quiet} ${s.btn}`}
              onClick={p.onClose}>{tr("swOkrOps.opsCancel")}</button>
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
  const { t: tr } = useLocale();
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
      <PageHead title={tr("swOkrOps.opsMineSchedule")}
        state={row === undefined || weeks[0] === undefined
          ? { word: tr("swW2C.opsNoSchedule") }
          : weekPublished(weeks[0], state)
            ? { word: tr("swOkrOps.opsPublished"), tone: "success" }
            : { word: tr("swOkrOps.opsDraft") }}
        lede={tr("swOkrOps.opsMineLede", { name: who.name(who.me) })} />
      {row === undefined ? <p className={k.muted}>
        {tr("swOkrOps.opsMineNoSchedule")}</p> : (
        <div className={k.grid}>
          {weeks.map((w) => (
            <Card key={w.id} as="section" pad="md" className={k.half}
              labelledBy={`${w.id}-t`}>
              <SectionHeader level={2} id={`${w.id}-t`}
                title={tr(w.from === from ? "swOkrOps.opsMineThisWeek"
                  : "swOkrOps.opsMineNextWeek",
                { range: rangeText(w.from, w.to, who.lang) })}
                count={weekPublished(w, state)
                  ? <StatusChip tone="positive">
                    {tr("swOkrOps.opsPublished")}</StatusChip>
                  : <StatusChip tone="attention">
                    {tr("swOkrOps.opsDraft")}</StatusChip>} />
              <ul className={k.rows}>
                {row.cells.filter((c) => c.date >= w.from && c.date <= w.to)
                  .map((c) => {
                    const can = swappable(c, t.asOf);
                    const body = (
                      <>
                        <span className={k.rowText}>
                          <strong>{c.date === t.asOf
                            ? tr("swOkrOps.opsMineToday",
                              { day: dayText(c.date, who.lang) })
                            : dayText(c.date, who.lang)}</strong>
                          <span className={k.muted}>{shiftWords(c, tr)}</span>
                        </span>
                        <span className={k.rowEnd}><ShiftPill cell={c} />
                        </span>
                      </>
                    );
                    // A day that cannot be swapped opens My calendar.
                    return can ? (
                      <li key={c.date} className={`${k.row} ${m.day} ${m.item}`}
                        data-today={c.date === t.asOf}>
                        <button type="button" data-row="day"
                          className={k.rowBtn}
                          aria-label={tr("swOkrOps.opsMineAskAria", {
                            day: dayText(c.date, who.lang),
                            shift: shiftWords(c, tr) })}
                          onClick={() => setAsk(c)}>{body}</button>
                      </li>
                    ) : (
                      <LinkItem key={c.date}
                        className={`${k.row} ${m.day} ${m.item}`}
                        href={cal} data-today={c.date === t.asOf}>{body}
                      </LinkItem>
                    );
                  })}
              </ul>
            </Card>
          ))}
          <Card as="section" pad="md" className={k.full}
            labelledBy="my-swaps"
            container={mine.length > 0}
            href={mine.length === 0 ? hrefOf("me", "shifts") : undefined}>
            <SectionHeader level={2} id="my-swaps"
              title={tr("swOkrOps.opsMineSwaps")} />
            {mine.length === 0 ? <p className={k.muted}>
              {tr("swOkrOps.opsMineNone")}</p> : (
              <ul className={k.rows}>
                {mine.map((x) => (
                  <LinkItem key={x.id} className={k.row} href={cal}>
                    <span className={k.rowText}>
                      <strong>{swapLine(x, who.name, dayText(x.date,
                        who.lang), tr)}</strong>
                      <span className={k.muted}>
                        {tr("swOkrOps.opsMineDecides",
                          { name: who.name(x.deciderId) })}</span>
                    </span>
                    <span className={k.rowEnd}>
                      <StatusChip tone={x.state === "waiting" ? "attention"
                        : x.state === "accepted" ? "positive" : "neutral"}>
                        {tr(x.state === "waiting" ? "swOkrOps.opsSwapWaiting"
                          : x.state === "accepted" ? "swOkrOps.opsSwapAgreed"
                            : "swOkrOps.opsSwapDeclined")}</StatusChip>
                      {x.isNew && x.state === "waiting" && (
                        <button type="button" className={`${b.btn} ${b.quiet} `
                          + s.btn} onClick={() => dispatch({
                          type: "swap-ask-undo", id: x.id })}>
                          {tr("swOkrOps.opsMineWithdraw")}</button>
                      )}
                    </span>
                  </LinkItem>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
      <SwapSheet cell={ask} onClose={() => setAsk(null)} />
    </div>
  );
}

/** My tasks (bb4): mine, overdue first; a row opens the task. */
export function MyTasks(p: { rest: string[] }) {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const { state } = useDemo();
  const rows = withProjectTasks(tasksOf(t, state, new Set([who.me])),
    PROJECT_TASKS, state, who.me, t.asOf, featureOn("projects"));
  return (
    <>
      <FilterList title={tr("swOkrOps.opsMineTasks")}
        lede={tr("swOkrOps.opsMineTasksLede")}
        rows={rows} rowKey={(x) => x.id}
        searchText={(x) => x.title}
        rowActions={(x) => <DoneButton task={x} />}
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
              href={hrefOf("me", "tasks", x.id)}>{x.title}</ItemLink>) },
          { key: "s", label: tr("swOkrOps.opsStatus"), render: (x) => (
            <PhaseChip phase={x.phase} />) },
          { key: "d", label: tr("swOkrOps.opsDeadline"), render: (x) =>
            deadlineText(x, t.asOf, who.lang, tr) },
          { key: "g", label: tr("swOkrOps.opsGivenBy"), render: (x) =>
            x.assignerId === who.me ? tr("swOkrOps.opsMineYou")
              : who.name(x.assignerId) },
        ]}
        empty={tr("swOkrOps.opsMineEmpty")} />
      <TaskSheet id={p.rest[1]} back={hrefOf("me", "tasks")}
        allowed={new Set([who.me])} />
    </>
  );
}
