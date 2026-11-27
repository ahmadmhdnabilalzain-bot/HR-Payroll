import { useRef, useState } from "react";
import type {
  ScheduleCellRow,
  ScheduleRowData,
} from "../demo/data/time-types";
import { useDemo } from "../demo/state";
import { dayText, rangeText } from "../people/words";
import b from "../ui/button.module.css";
import { PageHead, StatusPill } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { useTimeData, useWho } from "../time/shared";
import {
  mondayOf,
  onShift,
  scheduleRows,
  swapsOf,
  weekPublished,
  type SwapView,
} from "./model";
import { byTeam } from "./AttendanceToday";
import { ShiftPill, shiftWords } from "./parts";
import { useDepts } from "./TeamToday";
import s from "./ops.module.css";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Swipe left or right on phones: one day on, or one day back. */
export function useSwipe(onSwipe: (dir: 1 | -1) => void) {
  const start = useRef<number | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => { start.current = e.clientX; },
    onPointerUp: (e: React.PointerEvent) => {
      const x = start.current;
      start.current = null;
      if (x === null || Math.abs(e.clientX - x) < 48) return;
      const rtl = document.dir === "rtl" ? -1 : 1;
      onSwipe((e.clientX < x ? 1 : -1) * rtl as 1 | -1);
    },
  };
}

/** The week's days, Monday first. */
function daysOf(rows: ScheduleRowData[], from: string): string[] {
  const all = rows[0]?.cells.map((c) => c.date) ?? [];
  const i = all.indexOf(from);
  return i < 0 ? [] : all.slice(i, i + 7);
}

/** A swap's words: "Jose Reyes and Rafiq Hossain swap 29 October". */
export function swapLine(x: SwapView, name: (id: string) => string,
  date: string): string {
  return x.kind === "swap" ? `${name(x.fromId)} and ${name(x.toId)} ` +
    `swap ${date}` : `${name(x.toId)} covers ${name(x.fromId)}, ${date}`;
}

const STATE: Record<SwapView["state"], [string, "warn" | "ok" |
  "neutral"]> = { waiting: ["Waiting", "warn"],
  accepted: ["Agreed", "ok"], declined: ["Declined", "neutral"] };

/** Accept or decline a swap (the person's manager, HR or the GM). */
function SwapList(p: { swaps: SwapView[] }) {
  const who = useWho();
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const on = data.people.asOf;
  if (p.swaps.length === 0) {
    return <p className={s.muted}>No swap or cover requests.</p>;
  }
  return (
    <ul className={s.list}>
      {p.swaps.map((x) => {
        const mine = x.deciderId === who.me || who.role === "hr" ||
          who.role === "gm";
        const [w, tone] = STATE[x.state];
        return (
          <li key={x.id} className={s.item}>
            <span className={s.itemMain}>
              <strong>{swapLine(x, who.name, dayText(x.date, who.lang))}
              </strong>
              <span className={s.muted}>{x.reason || "No reason given."}
                {" "}Decides: {who.name(x.deciderId)}.</span>
            </span>
            <span className={s.itemEnd}>
              <StatusPill tone={tone}>{w}</StatusPill>
              {x.state === "waiting" && mine && x.fromId !== who.me && (
                <>
                  <button type="button" className={`${b.btn} ${b.secondary}`
                    + ` ${s.btn}`} onClick={() => {
                    dispatch({ type: "swap-decide", id: x.id, verdict: {
                      verdict: "accept", by: who.me, on } });
                    toast.show("Swap agreed. The schedule shows it.", () =>
                      dispatch({ type: "swap-undecide", id: x.id }));
                  }}>Agree</button>
                  <button type="button" className={`${b.btn} ${b.quiet} ` +
                    s.btn} onClick={() => {
                    dispatch({ type: "swap-decide", id: x.id, verdict: {
                      verdict: "decline", by: who.me, on } });
                    toast.show("Swap declined.", () =>
                      dispatch({ type: "swap-undecide", id: x.id }));
                  }}>Decline</button>
                </>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Schedules (bb4): the week grid. People down the side by team, Monday
 * to Sunday across, a shift pill in each cell, today's column marked,
 * how many are on shift each day, the week's publish status, and the
 * swap and cover requests. Phones get one day at a time (tap a day or
 * swipe). HR and the GM see everyone; a manager sees their team.
 */
export function Schedules() {
  const t = useTimeData();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const weeks = t.schedule.weeks;
  const first = Math.max(0, weeks.findIndex((w) => w.from ===
    mondayOf(t.asOf)));
  const [wi, setWi] = useState(first);
  const week = weeks[wi]!;
  const all = scheduleRows(t, state).filter((r) =>
    who.visible.has(r.employeeId));
  const d = useDepts(all.map((r) => r.employeeId));
  const rows = all.filter((r) => d.keep(r.employeeId));
  const days = daysOf(rows.length > 0 ? rows : all, week.from);
  const [day, setDay] = useState(Math.max(0, days.indexOf(t.asOf)));
  const swipe = useSwipe((dir) => setDay((x) => Math.min(6,
    Math.max(0, x + dir))));
  const published = weekPublished(week, state);
  const canPublish = (who.role === "hr" || who.role === "gm") &&
    week.status === "draft";
  const swaps = swapsOf(t, state).filter((x) => who.visible.has(x.fromId)
    || who.visible.has(x.toId));
  const team = (id: string) => rows.find((r) => r.employeeId === id)
    ?.departmentId ?? "";
  const grouped = byTeam(rows.map((r) => ({ ...r, id: r.employeeId })),
    (id) => team(id));
  const deptName = (id: string) => data.people.departments().find((x) =>
    x.id === id)?.name[who.lang] ?? id;
  const cellOf = (r: ScheduleRowData, date: string) =>
    r.cells.find((c) => c.date === date);
  const swapOn = (id: string, date: string) => swaps.some((x) =>
    x.state === "waiting" && x.date === date && (x.fromId === id ||
      x.toId === id));
  return (
    <div className={tpl.page}>
      <PageHead title="Schedules"
        lede={`${rangeText(week.from, week.to, who.lang)}. The working ` +
          "week is Monday to Friday; leave and public holidays block " +
          "the day."}
        badge={published ? <StatusPill tone="ok" pill>Published
        </StatusPill> : <StatusPill tone="warn" pill>Draft</StatusPill>}
        actions={canPublish ? (
          published ? (
            <button type="button" className={`${b.btn} ${b.quiet} ` +
              s.btn} onClick={() => dispatch({ type: "time-undo",
              id: week.id })}>Undo publish</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.primary} ` +
              s.btn} onClick={() => {
              dispatch({ type: "time-decide", id: week.id,
                verdict: "accept", by: who.me });
              toast.show("Week published to the team.", () =>
                dispatch({ type: "time-undo", id: week.id }));
            }}>Publish week</button>
          )) : undefined}
        meta={(
          <ul className={s.key} aria-label="Key">
            {t.schedule.key.map((k) => (
              <li key={k.kind}><ShiftPill cell={{ date: "", kind: k.kind,
                shiftId: null, hours: k.hours, pending: false,
                holiday: null }} /></li>
            ))}
            {(["off", "leave", "holiday"] as const).map((k) => (
              <li key={k}><ShiftPill cell={{ date: "", kind: k,
                shiftId: null, hours: null, pending: false,
                holiday: null }} /></li>
            ))}
          </ul>
        )} />
      <div className={s.filters}>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary} ` +
            s.btn} disabled={wi === 0} onClick={() => {
            setWi(wi - 1);
            setDay(0);
          }}>Previous week</button>
          <button type="button" className={`${b.btn} ${b.secondary} ` +
            s.btn} disabled={wi === weeks.length - 1} onClick={() => {
            setWi(wi + 1);
            setDay(0);
          }}>Next week</button>
          {wi !== first && (
            <button type="button" className={`${b.btn} ${b.quiet} ` +
              s.btn} onClick={() => {
              setWi(first);
              setDay(Math.max(0, days.indexOf(t.asOf)));
            }}>This week</button>
          )}
        </div>
        {d.picker}
      </div>
      <div className={s.weekView}>
        <div className={s.gridScroll} role="region" tabIndex={0}
          aria-label="The week's shifts, scrolls sideways">
          <table className={s.grid}>
            <thead>
              <tr>
                <th scope="col"><span className="visually-hidden">Who
                </span></th>
                {days.map((x, i) => (
                  <th key={x} scope="col" data-today={x === t.asOf}>
                    {DOW[i]} {Number(x.slice(8))}
                    {x === t.asOf && <span className="visually-hidden">
                      , today</span>}
                    <br /><span className={s.cover}>
                      {onShift(rows, x)} on shift</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grouped.map(([dep, people]) => [
                <tr key={`g-${dep}`} className={s.groupRow}>
                  <th scope="colgroup" colSpan={8}>{deptName(dep)}</th>
                </tr>,
                ...people.map((r) => (
                  <tr key={r.employeeId}>
                    <th scope="row">{who.name(r.employeeId)}</th>
                    {days.map((x) => {
                      const c = cellOf(r, x);
                      return (
                        <td key={x} data-today={x === t.asOf}>
                          {c !== undefined && <ShiftPill cell={c}
                            swap={swapOn(r.employeeId, x)} />}
                        </td>
                      );
                    })}
                  </tr>
                )),
              ])}
            </tbody>
          </table>
        </div>
      </div>
      <div className={s.dayView} {...swipe}>
        <div className={s.days} role="group" aria-label="Day">
          {days.map((x, i) => (
            <button key={x} type="button" aria-pressed={i === day}
              onClick={() => setDay(i)}>
              {DOW[i]} {Number(x.slice(8))}{x === t.asOf ? " ·" : ""}
            </button>
          ))}
        </div>
        <DayList key={days[day]} date={days[day] ?? ""} rows={rows}
          today={t.asOf} />
      </div>
      <section className={s.section} aria-labelledby="swaps-title">
        <h2 id="swaps-title" className={s.h2}>Swap and cover requests</h2>
        <SwapList swaps={swaps} />
      </section>
    </div>
  );
}

/** One day: who is on which shift (phones). */
function DayList(p: { date: string; rows: ScheduleRowData[];
  today: string }) {
  const who = useWho();
  if (p.date === "") return null;
  const items = p.rows.map((r) => ({ id: r.employeeId,
    cell: r.cells.find((c) => c.date === p.date) }))
    .filter((x): x is { id: string; cell: ScheduleCellRow } =>
      x.cell !== undefined);
  return (
    <>
      <p className={s.muted}>{dayText(p.date, who.lang)}
        {p.date === p.today ? ", today" : ""}.{" "}
        {onShift(p.rows, p.date)} on shift.</p>
      <ul className={s.list}>
        {items.map((x) => (
          <li key={x.id} className={s.item}>
            <span className={s.itemMain}>
              <strong>{who.name(x.id)}</strong>
              <span className={s.muted}>{shiftWords(x.cell)}</span>
            </span>
            <span className={s.itemEnd}><ShiftPill cell={x.cell} /></span>
          </li>
        ))}
      </ul>
    </>
  );
}
