import type { KeyboardEvent } from "react";
import { useRef } from "react";
import { Page, Tabs, mktHref } from "./bits";
import { calendarEntries, monthGrid, type CalEntry } from "./calc";
import { CalendarItem, ContentForm } from "./CalendarItem";
import { EntryLink, EntryRows, monthName, shiftMonth, ymOk } from
  "./calendar-bits";
import type { Mkt } from "./useMarketing";
import { addDays } from "./util";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import e from "./marketing-events.module.css";

const WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

function Grid(p: { mkt: Mkt; ym: string; list: CalEntry[] }) {
  const m = p.mkt;
  const { say } = m;
  const ref = useRef<HTMLTableElement>(null);
  const rtl = m.lang === "ar";
  const inMonth = m.today.startsWith(p.ym);
  const tabDay = inMonth ? m.today : `${p.ym}-01`;
  const key = (day: string) => (ev: KeyboardEvent<HTMLElement>): void => {
    if (ev.target !== ev.currentTarget) return;
    const step: Record<string, number> = { ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1, ArrowDown: 7, ArrowUp: -7 };
    const to = ev.key === "Home" ? `${p.ym}-01` : step[ev.key] === undefined
      ? "" : addDays(day, step[ev.key]!);
    if (to === "" || !to.startsWith(p.ym)) return;
    ev.preventDefault();
    ref.current?.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus();
  };
  return (
    <div className={e.gridWrap}>
      <table ref={ref} className={e.grid} role="grid"
        aria-label={say("cal.grid", { month: monthName(m, p.ym) })}>
        <thead><tr>
          {WEEK.map((d) => <th key={d} scope="col">
            {say(`cal.wd.${d}` as WordKey)}</th>)}
        </tr></thead>
        <tbody>
          {monthGrid(p.ym).map((row, i) => (
            <tr key={i}>
              {row.map((day, j) => {
                if (day === null) {
                  return <td key={j} className={`${e.cell} ${e.pad}`}
                    role="presentation" aria-hidden="true" />;
                }
                const here = p.list.filter((x) => x.date === day);
                const date = m.day(day);
                const label = here.length === 0
                  ? say("cal.cell.none", { date })
                  : here.length === 1 ? say("cal.cell.one", { date })
                    : say("cal.cell.many", { date, n: here.length });
                return (
                  <td key={day} className={e.cell} role="gridcell"
                    data-day={day} aria-label={label}
                    data-today={day === m.today}
                    {...(day === m.today ? { "aria-current": "date" } : {})}
                    tabIndex={day === tabDay ? 0 : -1}
                    onKeyDown={key(day)}>
                    <span className={e.day}>{Number(day.slice(8))}
                      {day === m.today ? <span className={e.sub}>
                        {say("cal.today")}</span> : null}</span>
                    <div className={e.stack}>
                      {here.map((x) => <EntryLink key={`${x.kind}-${x.id}`}
                        mkt={m} x={x} />)}
                    </div>
                  </td>);
              })}
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}

/** `#/marketing/calendar`: month grid, list view, content lines. */
export function CalendarView(p: { mkt: Mkt; rest: string[] }) {
  const m = p.mkt;
  const { say } = m;
  const [a, b2] = p.rest;
  if (a === "item" && b2 !== undefined) {
    return <CalendarItem mkt={m} id={b2} />;
  }
  const isList = a === "list";
  const ym = ymOk(a) ? a : m.today.slice(0, 7);
  const all = calendarEntries(m.w);
  const mine = all.filter((x) => x.date.startsWith(ym));
  const months = [...new Set(all.map((x) => x.date.slice(0, 7)))];
  const bar = (
    <div className={e.calBar}>
      <a className={e.navLink} href={mktHref("calendar", shiftMonth(ym,
        -1))} aria-label={say("cal.prev")}>
        <span aria-hidden="true">{m.lang === "ar" ? "›" : "‹"}</span>
        <span className="visually-hidden">{say("cal.prev")}</span></a>
      <h2 className={e.calTitle}>{isList ? say("cal.list.title")
        : monthName(m, ym)}</h2>
      <a className={e.navLink} href={mktHref("calendar", shiftMonth(ym,
        1))} aria-label={say("cal.next")}>
        <span aria-hidden="true">{m.lang === "ar" ? "‹" : "›"}</span>
        <span className="visually-hidden">{say("cal.next")}</span></a>
      <a className={e.navLink} href={mktHref("calendar")}>
        {say("cal.thisMonth")}</a>
    </div>);
  return (
    <Page title={say("core.tab.calendar")}>
      <Tabs at="calendar" />
      <p className={s.muted}>{say("cal.intro")}</p>
      <nav className={e.calBar} aria-label={say("cal.view.label")}>
        <a className={e.navLink} href={mktHref("calendar", ym)}
          {...(isList ? {} : { "aria-current": "page" as const })}>
          {say("cal.view.month")}</a>
        <a className={e.navLink} href={mktHref("calendar", "list")}
          {...(isList ? { "aria-current": "page" as const } : {})}>
          {say("cal.view.list")}</a>
      </nav>
      {isList ? (
        <>
          <h2 className={e.calTitle}>{say("cal.list.title")}</h2>
          {all.length === 0 ? <p className={s.empty}>
            {say("cal.empty.all")}</p> : months.map((mo) => (
            <section key={mo} aria-label={monthName(m, mo)}>
              <h3 className={e.monthHead}>{monthName(m, mo)}</h3>
              <EntryRows mkt={m} list={all.filter((x) =>
                x.date.startsWith(mo))} />
            </section>))}
        </>) : (
        <>
          {bar}
          <Grid mkt={m} ym={ym} list={mine} />
          <div className={e.monthList}>
            {mine.length === 0 ? null : <EntryRows mkt={m} list={mine} />}
          </div>
          {mine.length === 0 ? <p className={s.empty}>
            {say("cal.empty.month", { month: monthName(m, ym) })}</p>
            : null}
        </>)}
      <h2 className={s.h2}>{say("cal.add.title")}</h2>
      {m.canWork ? <ContentForm key={ym} mkt={m}
        date={m.today.startsWith(ym) ? m.today : `${ym}-01`} />
        : <p className={s.honest}>{say("cal.readOnly")}</p>}
    </Page>
  );
}
