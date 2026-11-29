import { workedMinutes } from "@payroll/time-client/clock";
import { hhmmOf, minuteOf } from "../demo/clock-state";
import { useDemo } from "../demo/state";
import { checksInInApp } from "../hrflags/workmode";
import b from "../ui/button.module.css";
import { dayView, meOf, todayOf } from "./model";
import { useClockActions, WORDS } from "./useClock";
import s from "./clock.module.css";

const hm = (m: number): string => `${Math.floor(m / 60)} h ${String(
  m % 60).padStart(2, "0")} min`;

const STATUS = { "not-in": "You have not logged attendance today.",
  working: "You are working.", "on-break": "You are on a break.",
  done: "You have logged your departure for today." } as const;

/** Words for one event line in today's list. */
const KIND = { in: "In", out: "Out", "break-start": "Break starts",
  "break-end": "Break ends" } as const;

/** Demo-only controls: the network, the demo clock, the agreement. */
function DemoControls() {
  const { data, state, dispatch } = useDemo();
  const me = meOf(data, state);
  const times = ["07:55", "08:05", "08:40", "12:00", "13:00", "17:05",
    "18:30", "21:00"];
  const agreed = state.clockConsent[me]?.agreed === true;
  return (
    <details className={s.demo}>
      <summary>Demo controls</summary>
      <div className={s.demoBody}>
        <label className={s.field}>Demo clock
          <select value={state.clockNow} onChange={(e) => dispatch({
            type: "clock-now", time: e.target.value })}>
            {[...new Set([state.clockNow, ...times])].sort().map((t) => (
              <option key={t} value={t}>{t}</option>))}
          </select></label>
        <label><input type="checkbox" checked={state.clockOnline}
          onChange={(e) => dispatch({ type: "clock-online",
            online: e.target.checked })} /> Online (untick to simulate
          no signal)</label>
        {agreed && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => dispatch({ type: "clock-consent-withdraw",
              employeeId: me, on: todayOf(data) })}>
            Withdraw my agreement to the photo</button>)}
      </div>
    </details>
  );
}

/** The clock: today's state, the next action, the day so far, undo. */
export function ClockCard() {
  const { data, state } = useDemo();
  const c = useClockActions();
  const v = c.view;
  const now = minuteOf(state.clockNow);
  const mine = dayView(data, state, c.me, todayOf(data));
  const waiting = mine.events.filter((e) => e.queued).length;
  const sh = v.shift;
  if (!checksInInApp(data, c.me)) {
    return (
      <section className={s.card} aria-labelledby="clock-title"
        data-testid="office-attendance">
        <h2 id="clock-title" className={s.title}>Your attendance</h2>
        <p className={s.big}>Your time comes from the office devices.</p>
        <p className={s.muted}>Logging attendance in the app is for
          people who work from home. At the office your punches come from
          the company's own attendance system, so there is nothing to do
          here.</p>
      </section>
    );
  }
  return (
    <section className={s.card} aria-labelledby="clock-title">
      <div className={s.head}>
        <h2 id="clock-title" className={s.title}>Log attendance</h2>
        {waiting > 0 && <span className={s.badge}>
          Waiting to send: {waiting}</span>}
      </div>
      <p className={s.big} role="status">{STATUS[v.phase]}</p>
      <p className={s.muted}>
        {sh === null || !sh.working ? "No shift today."
          : `Your shift today: ${sh.label}, ${sh.hours}.`}
        {v.inMinute !== null && ` In at ${hhmmOf(v.inMinute)}.`}
        {v.phase !== "not-in" && ` Worked so far: ${hm(workedMinutes(
          v.events.map((e) => ({ kind: e.kind, minute: e.minute })),
          now))}.`}
        {v.flags.lateMinutes > 0 && ` Late: ${v.flags.lateMinutes} min.`}
        {v.flags.earlyMinutes > 0 &&
          ` Early out: ${v.flags.earlyMinutes} min.`}
      </p>
      <div className={s.row}>
        {c.kinds.map((k, i) => (
          <button key={k} type="button" className={`${b.btn} ${
            i === 0 ? b.primary : b.secondary} ${s.tall}`}
          onClick={() => c.begin(k)}>{WORDS[k]}</button>))}
        {c.undo !== null && (
          <button type="button" className={`${b.btn} ${b.quiet} ${s.tall}`}
            onClick={c.takeBack}>Undo ({c.undo.seconds} s)</button>)}
      </div>
      {v.overtime !== null && (
        <p className={s.note}>{v.overtime.entry.minutes} minutes after your
          shift. It waits for a decision. It changes pay only if the
          company's policy says so.</p>)}
      {v.events.length > 0 && (
        <ul className={s.events} aria-label="Today's clock events">
          {v.events.map((e) => (
            <li key={e.id}><span>{KIND[e.kind]} {hhmmOf(e.minute)}
              {e.placeName !== null ? `, at ${e.placeName}` : ""}
              {e.away ? ", away from site" : ""}
              {e.deviceTime ? ", device time" : ""}</span>
            {e.queued && <span className={s.badge}>Waiting to send</span>}
            </li>))}
        </ul>)}
      <DemoControls />
      {c.sheets}
    </section>
  );
}
