import { useState } from "react";
import { Explainable } from "../components/explain";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { StatusPill } from "../ui/templates";
import { addDays, mondayOf, weekDates } from "./dates";
import { useTemp } from "./ctx";
import { sheetExplain } from "./explain";
import { daysProblem, hoursText, isOvernight, workedMinutes,
  type DayEntry } from "./hours";
import { mayAct, mayEnter, sitesFor } from "./model";
import { Field, Pick } from "./parts";
import { handedOff, type Sheet } from "./state";
import s from "./tempstaff.module.css";

const TONE = { submitted: "warn", signed: "ok", declined: "stop" } as const;
const WORD = { submitted: "stWaiting", signed: "stSigned",
  declined: "stDeclined" } as const;

/** Sign off, decline (with a reason) or take a sign-off back. */
export function SheetActions(p: { sheet: Sheet }) {
  const { tx, state, on, by, dispatch, say } = useTemp();
  const sh = p.sheet;
  if (!mayAct(state)) return null;
  if (sh.status === "signed") {
    return handedOff(state, sh) ? <p className={s.muted}>
      {tx("lockedByInvoice")}</p> : (
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            dispatch({ type: "tmp-sheet-reopen", id: sh.id, on, by });
            say("toastReopened");
          }}>{tx("reopen")}</button>
      </div>);
  }
  if (sh.status !== "submitted") return null;
  return (
    <div className={s.block}>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => {
            dispatch({ type: "tmp-sheet-sign", id: sh.id, on, by });
            say("toastSigned");
          }}>{tx("signOff")}</button>
      </div>
      <div className={s.row}>
        <DeclineControl label={tx("decline")}
          className={`${b.btn} ${b.secondary}`}
          title={tx("declineTitle")} submitLabel={tx("declineSubmit")}
          onDecline={(reason) => {
            dispatch({ type: "tmp-sheet-decline", id: sh.id, reason, on,
              by });
            say("toastDeclined");
          }} />
      </div>
    </div>
  );
}

interface Row { start: string; end: string; brk: string }
const EMPTY: Row = { start: "", end: "", brk: "0" };

/** Seven days of start, end and break; a day left blank is not on the
 * sheet. An end before the start reads as a shift past midnight. */
function EntryForm(p: { workerId: string; week: string; old: Sheet | null;
  done: () => void }) {
  const { tx, lang, on, by, dispatch, say } = useTemp();
  const dates = weekDates(p.week);
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(dates.map((d) => {
      const e = p.old?.days.find((x) => x.date === d);
      return [d, e === undefined ? EMPTY : { start: e.start, end: e.end,
        brk: String(e.breakMin) }];
    })));
  const days: DayEntry[] = dates.flatMap((d) => {
    const r = rows[d] ?? EMPTY;
    return r.start === "" && r.end === "" ? []
      : [{ date: d, start: r.start, end: r.end,
        breakMin: Number(r.brk === "" ? "0" : r.brk) }];
  });
  const problem = daysProblem(p.week, days);
  const set = (d: string, k: keyof Row, v: string): void =>
    setRows({ ...rows, [d]: { ...(rows[d] ?? EMPTY), [k]: v } });
  return (
    <form className={s.form} aria-label={tx("enterHours")}
      onSubmit={(e) => {
        e.preventDefault();
        if (problem !== "none") return;
        dispatch({ type: "tmp-sheet-enter", workerId: p.workerId,
          weekStart: p.week, days, on, by });
        say("toastEntered");
        p.done();
      }}>
      {dates.map((d) => {
        const r = rows[d] ?? EMPTY;
        const m = workedMinutes({ start: r.start, end: r.end,
          breakMin: Number(r.brk === "" ? "0" : r.brk) });
        return (
          <div key={d} className={s.day} style={{ gridColumn: "1 / -1" }}>
            <strong>{formatDate(d, lang)}</strong>
            <Field id={`st-${d}`} label={tx("start")} type="time"
              value={r.start} onChange={(v) => set(d, "start", v)} />
            <Field id={`en-${d}`} label={tx("end")} type="time"
              value={r.end} onChange={(v) => set(d, "end", v)} />
            <Field id={`br-${d}`} label={tx("breakMin")} type="number"
              value={r.brk} onChange={(v) => set(d, "brk", v)} />
            <span className={s.lineEnd}>
              {m === null || (r.start === "" && r.end === "") ? ""
                : `${tx("hoursN", { h: hoursText(m) })}${
                  isOvernight(r.start, r.end) ? ` ${tx("overnight")}` : ""
                }`}</span>
          </div>);
      })}
      <div className={s.row} style={{ gridColumn: "1 / -1" }}>
        <button type="submit" disabled={problem !== "none"}
          className={`${b.btn} ${b.primary}`}>{tx("saveHours")}</button>
        {problem !== "none" && problem !== "empty" && (
          <span className={s.muted} role="status">
            {tx(`prob_${problem}`)}</span>)}
      </div>
    </form>
  );
}

/** `#/tempstaff/sheets`: the hours of each temp for a week, entered by
 * the manager, signed off or declined by HR or the General manager. */
export function Sheets() {
  const { tx, lang, data, state, on, nameOfSite } = useTemp();
  const [week, setWeek] = useState(mondayOf(on));
  const [workerId, setWorkerId] = useState("");
  const sites = sitesFor(data, state);
  const dates = weekDates(week);
  const sheets = state.tmpSheets.filter((x) => x.weekStart === week &&
    sites.includes(x.siteId));
  const eligible = state.tmpWorkers.filter((w) =>
    state.tmpPlaces.some((p) => p.workerId === w.id &&
      dates.includes(p.date) && sites.includes(p.siteId)) &&
    state.tmpSheets.find((x) => x.workerId === w.id &&
      x.weekStart === week)?.status !== "signed");
  const old = state.tmpSheets.find((x) => x.workerId === workerId &&
    x.weekStart === week) ?? null;
  const nameOf = (id: string): string =>
    state.tmpWorkers.find((w) => w.id === id)?.name ?? id;
  return (
    <div className={s.block}>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setWeek(addDays(week, -7))}>{tx("prevWeek")}
        </button>
        <strong>{tx("weekOf", { date: formatDate(week, lang) })}</strong>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setWeek(addDays(week, 7))}>{tx("nextWeek")}
        </button>
      </div>
      {sheets.length === 0 ? (
        <p className={s.muted} data-testid="temp-no-sheet">
          {tx("noSheet")}</p>
      ) : (
        <ul className={s.list} data-testid="temp-sheets">
          {sheets.map((x) => (
            <li key={x.id} className={s.card} data-testid={`sheet-${x.ref}`}>
              <div className={s.row}>
                <span className={s.big}>{`${nameOf(x.workerId)} · ${x.ref}`}
                </span>
                <StatusPill tone={TONE[x.status]}>{tx(WORD[x.status])}
                </StatusPill>
                <Explainable explanation={sheetExplain(tx, lang, x)}>
                  <span>{tx("hoursN", { h: hoursText(x.minutes) })}</span>
                </Explainable>
                <span className={s.lineEnd}>{nameOfSite(x.siteId)}</span>
              </div>
              {x.status === "declined" && (
                <p className={s.note}>{tx("declinedBecause")}</p>)}
              {x.status === "declined" && <DeclineReason
                reason={x.reason === "" ? null : x.reason}
                className={s.note ?? ""} />}
              <SheetActions sheet={x} />
            </li>))}
        </ul>)}
      {mayEnter(state) && (
        <div className={s.block}>
          <h2 className={s.h2}>{tx("enterHours")}</h2>
          <Pick id="sh-worker" label={tx("temp")} value={workerId}
            onChange={setWorkerId} blank={tx("choose")}
            options={eligible.map((w) => ({ value: w.id,
              label: w.name }))} />
          {eligible.length === 0 && (
            <p className={s.muted}>{tx("noOneToEnter")}</p>)}
          {workerId !== "" && (
            <EntryForm key={`${workerId}-${week}-${old?.events.length ?? 0}`}
              workerId={workerId} week={week} old={old}
              done={() => setWorkerId("")} />)}
        </div>)}
    </div>
  );
}
