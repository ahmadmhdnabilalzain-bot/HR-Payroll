import { useRef, useState } from "react";
import type {
  ScheduleCellRow,
  ScheduleRowData,
} from "../demo/data/time-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import { dayText, rangeText } from "../people/words";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { PageHead, StatusPill } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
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
import { ShiftPill } from "./parts";
import { useDepts } from "./TeamToday";
import s from "./ops.module.css";
import k from "./TaskParts.module.css";
import a from "./Schedules.module.css";

const DOW: readonly MessageKey[] = ["swOkrOps.opsDowMon",
  "swOkrOps.opsDowTue", "swOkrOps.opsDowWed", "swOkrOps.opsDowThu",
  "swOkrOps.opsDowFri", "swOkrOps.opsDowSat", "swOkrOps.opsDowSun"];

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
  date: string, t: T): string {
  return x.kind === "swap" ? t("swOkrOps.opsSwapLineSwap", {
    from: name(x.fromId), to: name(x.toId), date })
    : t("swOkrOps.opsSwapLineCover", { from: name(x.fromId),
      to: name(x.toId), date });
}

const STATE: Record<SwapView["state"], [MessageKey, "warn" | "ok" |
  "neutral"]> = { waiting: ["swOkrOps.opsSwapWaiting", "warn"],
  accepted: ["swOkrOps.opsSwapAgreed", "ok"],
  declined: ["swOkrOps.opsSwapDeclined", "neutral"] };
const KIT = { warn: "attention", ok: "positive", neutral: "neutral" } as const;

/** Accept or decline a swap (the person's manager, HR or the GM). */
function SwapList(p: { swaps: SwapView[] }) {
  const { t: tr } = useLocale();
  const who = useWho();
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const on = data.people.asOf;
  if (p.swaps.length === 0) {
    return <p className={k.muted}>{tr("swOkrOps.opsSwapNone")}</p>;
  }
  return (
    <ul className={k.rows}>
      {p.swaps.map((x) => {
        const mine = x.deciderId === who.me || who.role === "hr" ||
          who.role === "gm";
        const [w, tone] = STATE[x.state];
        return (
          <li key={x.id} className={k.row}>
            <span className={k.rowText}>
              <strong>{swapLine(x, who.name, dayText(x.date, who.lang),
                tr)}</strong>
              <span className={k.muted}>
                {x.reason || tr("swOkrOps.opsSwapNoReason")}{" "}
                {tr("swOkrOps.opsSwapDecides",
                  { name: who.name(x.deciderId) })}</span>
              <DeclineReason reason={x.declineReason} />
            </span>
            <span className={k.rowEnd}>
              <StatusChip tone={KIT[tone]}>{tr(w)}</StatusChip>
              {x.state === "waiting" && mine && x.fromId !== who.me && (
                <>
                  <button type="button" className={`${b.btn} ${b.secondary}`
                    + ` ${s.btn}`} onClick={() => {
                    dispatch({ type: "swap-decide", id: x.id, verdict: {
                      verdict: "accept", by: who.me, on } });
                    toast.show(tr("swOkrOps.opsSwapAgreedToast"), () =>
                      dispatch({ type: "swap-undecide", id: x.id }));
                  }}>{tr("swOkrOps.opsSwapAgree")}</button>
                  <DeclineControl label={tr("swOkrOps.opsSwapDecline")}
                    title={tr("swOkrOps.opsSwapDeclineTitle")}
                    submitLabel={tr("swOkrOps.opsSwapDeclineSubmit")}
                    className={`${b.btn} ${b.quiet} ${s.btn}`}
                    onDecline={(reason) => {
                      dispatch({ type: "swap-decide", id: x.id, verdict: {
                        verdict: "decline", by: who.me, on, reason } });
                      toast.show(tr("swOkrOps.opsSwapDeclinedToast"), () =>
                        dispatch({ type: "swap-undecide", id: x.id }));
                    }} />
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
  const { t: tr } = useLocale();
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
  const todayIdx = (new Date(`${t.asOf}T00:00:00Z`).getUTCDay() + 6) % 7;
  const [day, setDay] = useState(todayIdx);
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
      <PageHead title={tr("swOkrOps.opsSchedTitle")}
        lede={tr("swOkrOps.opsSchedLede",
          { range: rangeText(week.from, week.to, who.lang) })}
        badge={published ? <StatusPill tone="ok" pill>
          {tr("swOkrOps.opsPublished")}</StatusPill>
          : <StatusPill tone="warn" pill>{tr("swOkrOps.opsDraft")}
          </StatusPill>}
        actions={canPublish ? (
          published ? (
            <button type="button" className={`${b.btn} ${b.quiet} ` +
              s.btn} onClick={() => dispatch({ type: "time-undo",
              id: week.id })}>
              {tr("swOkrOps.opsSchedUndo")}</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.primary} ` +
              s.btn} onClick={() => {
              dispatch({ type: "time-decide", id: week.id,
                verdict: "accept", by: who.me });
              toast.show(tr("swOkrOps.opsSchedPublished"), () =>
                dispatch({ type: "time-undo", id: week.id }));
            }}>{tr("swOkrOps.opsSchedPublish")}</button>
          )) : undefined}
        meta={(
          <ul className={s.key} aria-label={tr("swOkrOps.opsSchedKey")}>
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
      <Card pad="sm" className={k.cols}>
      <div className={s.filters}>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary} ` +
            s.btn} disabled={wi === 0} onClick={() => {
            setWi(wi - 1);
            setDay(0);
          }}>{tr("swOkrOps.opsSchedPrev")}</button>
          <button type="button" className={`${b.btn} ${b.secondary} ` +
            s.btn} disabled={wi === weeks.length - 1} onClick={() => {
            setWi(wi + 1);
            setDay(0);
          }}>{tr("swOkrOps.opsSchedNext")}</button>
          {wi !== first && (
            <button type="button" className={`${b.btn} ${b.quiet} ` +
              s.btn} onClick={() => {
              setWi(first);
              setDay(todayIdx);
            }}>{tr("swOkrOps.opsSchedThis")}</button>
          )}
        </div>
        {d.picker}
      </div>
      </Card>
      <div className={s.weekView}>
        <Card pad="none" className={`${k.cols} ${a.gridCard}`}>
        <div className={`${s.gridScroll} ${a.scroll}`} role="region"
          tabIndex={0} aria-label={tr("swOkrOps.opsSchedGridAria")}>
          <table className={s.grid}>
            <thead>
              <tr>
                <th scope="col"><span className="visually-hidden">
                  {tr("swOkrOps.opsSchedWho")}</span></th>
                {days.map((x, i) => (
                  <th key={x} scope="col" data-today={x === t.asOf}>
                    {tr(DOW[i]!)} {Number(x.slice(8))}
                    {x === t.asOf && <span className="visually-hidden">
                      {tr("swOkrOps.opsSchedTodayHidden")}</span>}
                    <br /><span className={s.cover}>
                      {tr("swOkrOps.opsSchedOnShift",
                        { n: onShift(rows, x) })}</span>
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
        </Card>
      </div>
      <div className={s.dayView} {...swipe}>
      <Card pad="md" className={k.cols}>
        <div className={s.days} role="group"
          aria-label={tr("swOkrOps.opsSchedDayAria")}>
          {days.map((x, i) => (
            <button key={x} type="button" aria-pressed={i === day}
              onClick={() => setDay(i)}>
              {tr(DOW[i]!)} {Number(x.slice(8))}{x === t.asOf ? " ·" : ""}
            </button>
          ))}
        </div>
        <DayList key={days[day]} date={days[day] ?? ""} rows={rows}
          today={t.asOf} />
      </Card>
      </div>
      <Card as="section" pad="md" className={k.cols}
        labelledBy="swaps-title">
        <SectionHeader level={2} id="swaps-title"
          title={tr("swOkrOps.opsSchedSwaps")} />
        <SwapList swaps={swaps} />
      </Card>
    </div>
  );
}

/** One day: who is on which shift (phones). */
function DayList(p: { date: string; rows: ScheduleRowData[];
  today: string }) {
  const { t: tr } = useLocale();
  const who = useWho();
  if (p.date === "") return null;
  const items = p.rows.map((r) => ({ id: r.employeeId,
    cell: r.cells.find((c) => c.date === p.date) }))
    .filter((x): x is { id: string; cell: ScheduleCellRow } =>
      x.cell !== undefined);
  return (
    <>
      <p className={k.muted}>{tr(p.date === p.today
        ? "swOkrOps.opsSchedDayLineToday" : "swOkrOps.opsSchedDayLine",
      { day: dayText(p.date, who.lang), n: onShift(p.rows, p.date) })}</p>
      <ul className={k.rows}>
        {items.map((x) => (
          <li key={x.id} className={k.row}>
            <span className={k.rowMain}>
              <Avatar id={x.id} name={who.name(x.id)} size={32} />
              <strong>{who.name(x.id)}</strong>
            </span>
            <ShiftPill cell={x.cell} />
          </li>
        ))}
      </ul>
    </>
  );
}
