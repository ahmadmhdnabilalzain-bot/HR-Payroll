import { workedMinutes } from "@payroll/time-client/clock";
import { hhmmOf, minuteOf } from "../demo/clock-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { checksInInApp } from "../hrflags/workmode";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty } from "../ui/templates";
import { dayView, meOf, todayOf } from "./model";
import { useClockActions } from "./useClock";
import { ACTION_WORD } from "./words";
import s from "./clock.module.css";

const hm = (m: number): string => `${Math.floor(m / 60)} h ${String(
  m % 60).padStart(2, "0")} min`;

const STATUS: Record<string, MessageKey> = {
  "not-in": "swMisc.clockStatusNotIn",
  working: "swMisc.clockStatusWorking",
  "on-break": "swMisc.clockStatusBreak",
  done: "swMisc.clockStatusDone" };

/** Words for one event line in today's list. */
const KIND = { in: "swMisc.clockKindIn", out: "swMisc.clockKindOut",
  "break-start": "swMisc.clockKindBreakStart",
  "break-end": "swMisc.clockKindBreakEnd" } as const satisfies
  Record<string, MessageKey>;

/**
 * Demo-only controls: the network, the demo clock, the agreement. Boxed
 * and labelled "demo only", apart from the real controls above.
 */
function DemoControls() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const me = meOf(data, state);
  const times = ["07:55", "08:05", "08:40", "12:00", "13:00", "17:05",
    "18:30", "21:00"];
  const agreed = state.clockConsent[me]?.agreed === true;
  return (
    <details className={s.demo}>
      <summary>{t("swMisc.clockDemoControls")}</summary>
      <div className={s.demoBody}>
        <p className={s.muted}>{t("swMisc.clockDemoNote")}</p>
        <label className={s.field}>{t("swMisc.clockDemoClock")}
          <select value={state.clockNow} onChange={(e) => dispatch({
            type: "clock-now", time: e.target.value })}>
            {[...new Set([state.clockNow, ...times])].sort().map((t) => (
              <option key={t} value={t}>{t}</option>))}
          </select></label>
        <label><input type="checkbox" checked={state.clockOnline}
          onChange={(e) => dispatch({ type: "clock-online",
            online: e.target.checked })} /> {t("swMisc.clockOnline")}</label>
        {agreed && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => dispatch({ type: "clock-consent-withdraw",
              employeeId: me, on: todayOf(data) })}>
            {t("swMisc.clockWithdraw")}</button>)}
      </div>
    </details>
  );
}

/** The clock: today's state, the next action, the day so far, undo. */
export function ClockCard() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const c = useClockActions();
  const v = c.view;
  const now = minuteOf(state.clockNow);
  const mine = dayView(data, state, c.me, todayOf(data));
  const waiting = mine.events.filter((e) => e.queued).length;
  const sh = v.shift;
  if (!checksInInApp(data, c.me)) {
    return (
      <Card as="section" labelledBy="clock-title" pad="md" informational
        data-testid="office-attendance">
        <div className={s.stack}>
          <SectionHeader level={2} id="clock-title"
            title={t("swMisc.clockYourAttendance")} />
          <p className={s.big}>{t("swMisc.clockOfficeTime")}</p>
          <p className={s.muted}>{t("swMisc.clockOfficeNote")}</p>
        </div>
      </Card>
    );
  }
  return (
    <Card as="section" labelledBy="clock-title" pad="md">
      <div className={s.stack}>
        <SectionHeader level={2} id="clock-title"
          title={t("swMisc.clockLogAttendance")} action={waiting > 0 ? (
            <StatusChip tone="attention">
              {t("swMisc.clockWaitingCount", { count: waiting })}
            </StatusChip>) : undefined} />
      {v.phase === "not-in"
        ? <Empty compact title={t(STATUS[v.phase]!)} />
        : <p className={s.big} role="status">{t(STATUS[v.phase]!)}</p>}
      <p className={s.muted}>
        {sh === null || !sh.working ? t("swMisc.clockNoShift")
          : t("swMisc.clockShiftToday", { label: sh.label,
            hours: sh.hours })}
        {v.inMinute !== null && ` ${t("swMisc.clockInAt", {
          time: hhmmOf(v.inMinute) })}`}
        {v.phase !== "not-in" && ` ${t("swMisc.clockWorkedSoFar", {
          time: hm(workedMinutes(
            v.events.map((e) => ({ kind: e.kind, minute: e.minute })),
            now)) })}`}
        {v.flags.lateMinutes > 0 && ` ${t("swMisc.clockLate", {
          count: v.flags.lateMinutes })}`}
        {v.flags.earlyMinutes > 0 && ` ${t("swMisc.clockEarlyOut", {
          count: v.flags.earlyMinutes })}`}
      </p>
      <div className={s.row}>
        {c.kinds.map((k, i) => (
          <button key={k} type="button" className={`${b.btn} ${
            i === 0 ? b.primary : b.secondary} ${s.tall}`}
          onClick={() => c.begin(k)}>{t(ACTION_WORD[k])}</button>))}
        {c.undo !== null && (
          <button type="button" className={`${b.btn} ${b.quiet} ${s.tall}`}
            onClick={c.takeBack}>
            {t("swMisc.clockUndo", { seconds: c.undo.seconds })}</button>)}
      </div>
      {v.overtime !== null && (
        <p className={s.note}>{t("swMisc.clockOvertimeNote",
          { minutes: v.overtime.entry.minutes })}</p>)}
      {v.events.length > 0 && (
        <ul className={s.events} aria-label={t("swMisc.clockTodayEvents")}>
          {v.events.map((e) => (
            <li key={e.id}><span>{t(KIND[e.kind])} {hhmmOf(e.minute)}
              {e.placeName !== null ? `, at ${e.placeName}` : ""}
              {e.away ? t("swMisc.clockAway") : ""}
              {e.deviceTime ? t("swMisc.clockDeviceTime") : ""}</span>
            {e.queued && <StatusChip tone="attention" quiet>
              {t("swMisc.clockWaitingToSend")}</StatusChip>}
            </li>))}
        </ul>)}
      <DemoControls />
      {c.sheets}
      </div>
    </Card>
  );
}
