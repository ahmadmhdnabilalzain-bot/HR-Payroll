import { useState } from "react";
import type { LeaveTypeId } from "../demo/data/people-types";
import { useDemo } from "../demo/state";
import { requestRows, leaveIds, type RequestRow } from "../demo/time-off";
import { formatMonth } from "../i18n/format";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import { MonthMeetings } from "../meetings/MonthMeetings";
import { daysText, rangeText } from "../people/words";
import { Icon } from "../ui/Icon";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import b from "../ui/button.module.css";
import p from "../people/page.module.css";
import s from "./timeoff.module.css";
import v from "./TimeOffV2.module.css";
import {
  addDays,
  daysFrom,
  groupByWeek,
  isWeekend,
  monthDays,
  offIn,
  shiftMonth,
} from "./window";

const TYPE: Record<LeaveTypeId, MessageKey> = {
  "lt-annual": "timeoff.annual", "lt-sick": "timeoff.sick",
  "lt-unpaid": "timeoff.unpaid", "lt-maternity": "timeoff.maternity",
  "lt-parental": "timeoff.parental", "lt-bereavement": "timeoff.bereavement",
  "lt-study": "timeoff.study",
};

/** The window shows this many weeks from today. */
const WEEKS = 6;

/** Booked and waiting time off overlapping a month, one row a person. */
export function offInMonth(rows: RequestRow[], ym: string): RequestRow[] {
  const days = monthDays(ym);
  return offIn(rows, days[0] ?? "", days.at(-1) ?? "");
}

type View = "weeks" | "month";

/**
 * Who is off: by default the six weeks from today, one row a person,
 * with quiet bars on a day grid (booked filled, waiting outlined),
 * weekends and public holidays shaded, and today marked. A request that
 * crosses a month end is one continuous bar. The month view stays as an
 * option. On a phone it becomes a list by week; each request is listed
 * once, under the week it starts in.
 */
export function TeamCalendar() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const today = data.people.asOf;
  const holiday = (iso: string) => data.people.holidayOn(iso);
  const rest = (iso: string) => isWeekend(iso) || holiday(iso) !== null;
  const ids = new Set(leaveIds(data, state));
  const all = requestRows(data, state).filter((r) => ids.has(r.employeeId));
  const [view, setView] = useState<View>("weeks");
  const [from, setFrom] = useState(today);
  const [ym, setYm] = useState(today.slice(0, 7));
  const days = view === "weeks" ? daysFrom(from, WEEKS * 7)
    : monthDays(ym);
  const first = days[0] ?? today;
  const last = days.at(-1) ?? today;
  const label = view === "weeks" ? rangeText(first, last, lang)
    : formatMonth(ym, lang);
  const rows = offIn(all, first, last);
  const people = [...new Set(rows.map((r) => r.employeeId))];
  const move = (by: number): void => {
    if (view === "weeks") setFrom(addDays(from, by * 7));
    else setYm(shiftMonth(ym, by));
  };
  const goToday = (): void => {
    setFrom(today);
    setYm(today.slice(0, 7));
  };
  const weeks = groupByWeek(rows, days);
  return (
    <Card as="section" labelledBy="cal-title" className={v.card}>
      <SectionHeader level={2} id="cal-title" title={t("timeoff.calendar")}
        action={(
          <span className={s.monthNav}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-pressed={view === "weeks"}
              onClick={() => setView("weeks")}>
              {t("timeoff.viewWeeks")}
            </button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-pressed={view === "month"}
              onClick={() => setView("month")}>
              {t("timeoff.viewMonth")}
            </button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={goToday}>
              {t("timeoff.today")}
            </button>
            <button type="button" className={s.navBtn}
              aria-label={view === "weeks" ? t("timeoff.prevWeeks")
                : t("timeoff.prevMonth")}
              onClick={() => move(-1)}>
              <span className={s.flip}><Icon name="chevronEnd" size={18} />
              </span>
            </button>
            <span className={s.month} aria-live="polite">{label}</span>
            <button type="button" className={s.navBtn}
              aria-label={view === "weeks" ? t("timeoff.nextWeeks")
                : t("timeoff.nextMonth")}
              onClick={() => move(1)}>
              <Icon name="chevronEnd" size={18} />
            </button>
          </span>
        )} />
      {people.length === 0 ? (
        <p className={p.empty}>{view === "weeks"
          ? t("timeoff.calendarEmptyWindow")
          : t("timeoff.calendarEmpty", { month: label })}</p>
      ) : (
        <>
          <div className={v.scroll}>
          <div className={s.grid} role="table" aria-label={label}
            style={{ gridTemplateColumns:
              `minmax(160px, 220px) repeat(${days.length}, minmax(0, 1fr))` }}>
            <div role="row" className={s.gridRow}>
              <span role="columnheader" className={s.gridCorner}>
                <span className="visually-hidden">{t("timeoff.employee")}
                </span>
              </span>
              {days.map((d) => (
                <span key={d} role="columnheader" className={s.dayHead}
                  data-weekend={rest(d)} data-today={d === today}
                  title={holiday(d) ?? undefined}>
                  {Number(d.slice(8))}
                </span>
              ))}
            </div>
            {people.map((id) => {
              const mine = rows.filter((r) => r.employeeId === id);
              const who = data.people.person(id);
              return (
                <div key={id} role="row" className={s.gridRow}>
                  <span role="rowheader" className={s.gridName}>
                    <span>{who?.name[lang]}</span>
                    <span className={s.gridType}>
                      {[...new Set(mine.map((r) => t(TYPE[r.leaveTypeId])))]
                        .join(", ")}
                    </span>
                  </span>
                  {days.map((d) => {
                    const r = mine.find((x) => x.startDate <= d &&
                      d <= x.endDate);
                    const on = r !== undefined && !rest(d);
                    return (
                      <span key={d} role="cell" className={s.cell}
                        data-weekend={rest(d)} data-today={d === today}
                        data-on={on ? r.state : undefined}
                        data-start={on && (r.startDate === d || d === first ||
                          rest(addDays(d, -1)))}
                        data-end={on && (r.endDate === d ||
                          rest(addDays(d, 1)))}>
                        {on && <span className="visually-hidden">
                          {t(r.state === "booked" ? "timeoff.legendBooked"
                            : "timeoff.legendWaiting")}</span>}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
          </div>
          <ul className={s.offList}>
            {weeks.map((w) => (
              <li key={w.weekStart} className={s.weekGroup}>
                <p className={s.weekHead}>
                  {rangeText(w.weekStart, addDays(w.weekStart, 6), lang)}
                </p>
                <ul className={s.weekItems}>
                  {w.rows.map((r) => (
                    <li key={r.id} className={s.offItem}>
                      <span className={s.offName}>
                        {data.people.person(r.employeeId)?.name[lang]}
                      </span>
                      <span className={s.offWhen}>
                        {t(TYPE[r.leaveTypeId])} · {rangeText(r.startDate,
                          r.endDate, lang)} · {daysText(r.halves, t, lang)}
                      </span>
                      <StatusChip tone={r.state === "booked" ? "positive"
                        : "attention"}>
                        {t(r.state === "booked" ? "timeoff.legendBooked"
                          : "timeoff.legendWaiting")}
                      </StatusChip>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <p className={s.legend}>
            <span className={s.key} data-on="booked" aria-hidden="true" />
            {t("timeoff.legendBooked")}
            <span className={s.key} data-on="waiting" aria-hidden="true" />
            {t("timeoff.legendWaiting")}
            <span className={s.key} data-on="rest" aria-hidden="true" />
            {t("timeoff.legendRest")}
          </p>
        </>
      )}
      <MonthMeetings days={days} visible={ids} />
    </Card>
  );
}
