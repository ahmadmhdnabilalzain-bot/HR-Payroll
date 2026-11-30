import { useMemo, useState } from "react";
import { formatDate } from "../../i18n/format";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { demoCompany } from "../../tenant/company";
import { addDaysIso, useDeskLite } from "../ctx";
import { Basis, Page, Strip } from "../ui";
import s from "../desk.module.css";
import { missingWord, NOTE_ENGINE, NOTE_PAY, snapshotDoc }
  from "./doc";
import { AHEAD_DAYS, earliestOf, latestOf, offsetOf, snapshotOf }
  from "./model";

/**
 * `#/desk/asof`: the company on any date. Drag the day or type it:
 * people employed, by department, and the engine's end-of-service and
 * unused-leave figures for that date; for a coming date, the dated
 * events between today and then. Pay uses today's rates (past rates are
 * not held, and the page says so). HR and the General manager only.
 */
export function AsOf(_p: { rest: string[] }) {
  const c = useDeskLite();
  const co = useMemo(() => demoCompany(), []);
  const [date, setDate] = useState(c.asOf);
  const depts = useMemo(() => new Map(c.d.people.departments().map(
    (d) => [d.id, d.name.en])), [c.d]);
  const x = useMemo(() => snapshotOf(co, c.asOf, date,
    (id) => depts.get(id) ?? id), [co, c.asOf, date, depts]);
  const lo = earliestOf(co);
  const hi = latestOf(c.asOf);
  const day = (iso: string): string => formatDate(iso, "en");
  return (
    <Page id="asof" title="The company on a date"
      state={{ word: x.direction === "today" ? "Today"
        : x.direction === "past" ? "Past date" : "Future date" }}
      lede="Move the date to see who was employed then, or will be, and
        the figures the engine gives for it."
      actions={<DownloadDoc filename={`company-on-${x.date}`}
        doc={() => snapshotDoc(x, c.asOf)} />}>
      <form className={s.form} onSubmit={(e) => e.preventDefault()}>
        <div className={s.row}>
          <label className={s.field}>Date
            <input className={s.input} type="date" value={date} min={lo}
              max={hi} onChange={(e) => e.target.value !== "" &&
                setDate(e.target.value)} /></label>
          <label className={s.field}>Days from today
            <input className={s.input} type="range" min={offsetOf(c.asOf,
              lo)} max={AHEAD_DAYS} value={offsetOf(c.asOf, x.date)}
            onChange={(e) => setDate(addDaysIso(c.asOf,
              Number(e.target.value)))} /></label>
        </div>
      </form>
      <p role="status" className={s.meta}>
        {x.direction === "today" ? "Today" : x.direction === "past"
          ? "In the past" : "In the future"}: {day(x.date)}.</p>
      <Strip items={[["People employed", x.headcount],
        ["Monthly basic pay", <Money key="b" value={x.basicBill}
          size="md" />],
        ["End of service, computed", x.entitlement === null
          ? missingWord(x.missing)
          : <Money key="e" value={x.entitlement} size="md" />],
        ["Unused leave", x.leaveValue === null ? missingWord(x.missing)
          : <Money key="l" value={x.leaveValue} size="md" />]]} />
      <section className={s.section} aria-label="By department">
        <h2 className={s.h2}>By department</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Department</th><th>People</th></tr></thead>
            <tbody>
              {x.byDept.map((r) => (
                <tr key={r.departmentId}><td>{r.name}</td>
                  <td>{r.count}</td></tr>))}
            </tbody>
          </table>
        </div>
      </section>
      {x.direction === "past" && (x.joinedSince.length > 0 ||
        x.leftSince.length > 0) && (
        <p className={s.meta}>Since then: {x.joinedSince.length > 0 &&
          `joined ${x.joinedSince.join(", ")}. `}{x.leftSince.length > 0 &&
          `left ${x.leftSince.join(", ")}.`}</p>)}
      {x.direction === "future" && (
        <section className={s.section} aria-label="Dated events">
          <h2 className={s.h2}>Dated events from today to then</h2>
          {x.events.length === 0 ? (
            <p className={s.muted}>No dated events in that time.</p>
          ) : (
            <ul className={s.list}>
              {x.events.map((e) => (
                <li key={`${e.date}-${e.employeeId}-${e.kind}`}
                  className={s.meta}>{day(e.date)}: {e.text}</li>))}
            </ul>)}
        </section>)}
      <Basis>{NOTE_PAY} {NOTE_ENGINE}</Basis>
    </Page>
  );
}
