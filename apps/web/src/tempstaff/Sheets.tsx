import { useState } from "react";
import { Explainable } from "../components/explain";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { addDays, mondayOf, weekDates } from "./dates";
import { useTemp } from "./ctx";
import { sheetExplain } from "./explain";
import { daysProblem, hoursText, isOvernight, workedMinutes,
  type DayEntry } from "./hours";
import { mayAct, mayEnter, sitesFor } from "./model";
import { Field, Pick } from "./parts";
import { handedOff, type Sheet } from "./state";
import s from "./tempstaff.module.css";

const TONE = { submitted: "attention", signed: "positive",
  declined: "critical" } as const;
const WORD = { submitted: "stWaiting", signed: "stSigned",
  declined: "stDeclined" } as const;

/** Sign off, decline (with a reason) or take a sign-off back. */
export function SheetActions(p: { sheet: Sheet }) {
  const { tx, state, on, by, dispatch, say } = useTemp();
  const [reason, setReason] = useState("");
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
      <form className={s.row} onSubmit={(e) => {
        e.preventDefault();
        if (reason.trim() === "") return;
        dispatch({ type: "tmp-sheet-decline", id: sh.id, reason, on, by });
        say("toastDeclined");
        setReason("");
      }}>
        <Field id={`dec-${sh.id}`} label={tx("declineReason")}
          value={reason} onChange={setReason} />
        <button type="submit" disabled={reason.trim() === ""}
          className={`${b.btn} ${b.secondary}`}>{tx("decline")}</button>
      </form>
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
    <Card as="section" pad="md" container>
      <form className={s.fields} aria-label={tx("enterHours")}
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
        <div className={`${s.row} ${s.wide}`}>
          <button type="submit" disabled={problem !== "none"}
            className={`${b.btn} ${b.primary}`}>{tx("saveHours")}</button>
          {problem !== "none" && problem !== "empty" && (
            <span className={s.muted} role="status">
              {tx(`prob_${problem}`)}</span>)}
        </div>
      </form>
    </Card>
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
            <li key={x.id} data-testid={`sheet-${x.ref}`}>
              <Card container pad="md">
                <SectionHeader level={3}
                  title={`${nameOf(x.workerId)} · ${x.ref}`} />
                <div className={s.row}>
                  <StatusChip tone={TONE[x.status]}>{tx(WORD[x.status])}
                  </StatusChip>
                  <Explainable explanation={sheetExplain(tx, lang, x)}>
                    <span>{tx("hoursN", { h: hoursText(x.minutes) })}</span>
                  </Explainable>
                  <span className={s.lineEnd}>{nameOfSite(x.siteId)}</span>
                </div>
                {x.status === "declined" && (
                  <Card informational variant="flat" pad="sm">
                    <p className={s.body}>
                      {`${tx("declinedBecause")} ${x.reason}`}</p>
                  </Card>)}
                <SheetActions sheet={x} />
              </Card>
            </li>))}
        </ul>)}
      {mayEnter(state) && (
        <div className={s.block}>
          <SectionHeader title={tx("enterHours")} />
          <Card as="section" pad="md" container>
            <Pick id="sh-worker" label={tx("temp")} value={workerId}
              onChange={setWorkerId} blank={tx("choose")}
              options={eligible.map((w) => ({ value: w.id,
                label: w.name }))} />
            {eligible.length === 0 && (
              <p className={s.muted}>{tx("noOneToEnter")}</p>)}
          </Card>
          {workerId !== "" && (
            <EntryForm key={`${workerId}-${week}-${old?.events.length ?? 0}`}
              workerId={workerId} week={week} old={old}
              done={() => setWorkerId("")} />)}
        </div>)}
    </div>
  );
}
