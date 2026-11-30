import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { formatDayMonth } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { useDeskLite } from "../ctx";
import { Basis, Page, Pill, Strip } from "../ui";
import s from "../desk.module.css";
import { coverageDoc } from "./doc";
import { addDaysIso } from "../ctx";
import { checkDates, MAX_DAYS, suggestStart, summaryOf, TEAM_MIN_IN_PCT,
  type DayCell } from "./model";

/**
 * `#/desk/dates`: pick leave dates and see the team's cover for each
 * day before you ask. It shows how many of the team are in, the
 * company's own calendar notes, and your own leave on those days. It
 * decides nothing: the request goes to the approver as usual. An
 * employee sees counts; a manager or HR also sees who.
 */
export function Dates(_p: { rest: string[] }) {
  const c = useDeskLite();
  const start = suggestStart(c);
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(addDaysIso(start, 4));
  const r = checkDates(c, from, to);
  const days = r.ok ? r.days : [];
  const day = (iso: string): string => formatDayMonth(iso, "en");
  return (
    <Page id="dates" title="Check dates before you ask"
      state={!r.ok ? { word: "Check the dates", tone: "warning" }
        : days.some((x) => x.thin) ? { word: "Thin cover",
          tone: "warning" } : { word: "Cover is fine" }}
      lede="Pick the days you want off. The page shows how much of your
        team is in on each one, and anything in the company's calendar.">
      <form className={s.form} onSubmit={(e) => e.preventDefault()}>
        <div className={s.row}>
          <label className={s.field}>First day
            <input className={s.input} type="date" value={from}
              onChange={(e) => setFrom(e.target.value)} /></label>
          <label className={s.field}>Last day
            <input className={s.input} type="date" value={to}
              onChange={(e) => setTo(e.target.value)} /></label>
        </div>
      </form>
      {!r.ok && <p className={s.warn} role="alert">{r.why}</p>}
      {r.ok && (
        <>
          <p role="status" className={s.meta}>{summaryOf(days)}</p>
          <Strip items={r.masked ? [["Days checked", days.length]]
            : [["Days checked", days.length], ["Team size", r.team],
              ["Days with thin cover", days.filter((x) => x.thin)
                .length]]} />
          <ol className={s.days} aria-label="Cover by day">
            {days.map((x) => <Day key={x.date} x={x} day={day} />)}
          </ol>
          <div className={s.actions}>
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("me", "leave")}>Ask for these days</a>
            <DownloadDoc filename={`team-cover-${from}`}
              doc={() => coverageDoc(days, c.name(c.viewer.me), c.asOf)} />
          </div>
        </>)}
      <Basis>Read from: booked leave and leave waiting for a decision, who
        reports to whom, and the dates the company entered in its
        calendar. Cover is thin when fewer than {TEAM_MIN_IN_PCT} in 100
        of the team are in; a company may set its own line. Checks span at
        most {MAX_DAYS} days.</Basis>
    </Page>
  );
}

function Day(p: { x: DayCell; day(iso: string): string }) {
  const { x } = p;
  return (
    <li className={`${s.day} ${x.thin ? s.dayStrong : ""}`}>
      <span>{p.day(x.date)}</span>
      <span>{x.masked ? "Counts hidden: small team" : x.team === 0
        ? "No team to compare"
        : `${String(x.team - x.away)} of ${String(x.team)} in`}</span>
      {x.thin && <Pill strong>Thin cover</Pill>}
      {x.asked > 0 && <span className={s.meta}>{String(x.asked)} asked
        </span>}
      {x.own !== null && <span>Your leave ({x.own})</span>}
      {x.warnings.map((w) => <span key={w.rule} className={s.meta}>
        {w.words}</span>)}
      {x.names.length > 0 && <span className={s.meta}>
        {x.names.join(", ")}</span>}
    </li>
  );
}
