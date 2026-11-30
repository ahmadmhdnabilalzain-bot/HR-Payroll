import { useLocale } from "../../i18n/LocaleProvider";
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
  const { t } = useLocale();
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
    <Page id="asof" title={t("swDesk.asofTitle")}
      state={{ word: x.direction === "today" ? t("swW2F.asofWordToday")
        : x.direction === "past" ? t("swW2F.asofWordPast")
          : t("swW2F.asofWordFuture") }}
      lede={t("swDesk.asofLede")}
      actions={<DownloadDoc filename={`company-on-${x.date}`}
        doc={() => snapshotDoc(x, c.asOf)} />}>
      <form className={s.form} onSubmit={(e) => e.preventDefault()}>
        <div className={s.row}>
          <label className={s.field}>{t("swDesk.asofDate")}
            <input className={s.input} type="date" value={date} min={lo}
              max={hi} onChange={(e) => e.target.value !== "" &&
                setDate(e.target.value)} /></label>
          <label className={s.field}>{t("swDesk.asofDaysFrom")}
            <input className={s.input} type="range" min={offsetOf(c.asOf,
              lo)} max={AHEAD_DAYS} value={offsetOf(c.asOf, x.date)}
            onChange={(e) => setDate(addDaysIso(c.asOf,
              Number(e.target.value)))} /></label>
        </div>
      </form>
      <p role="status" className={s.meta}>
        {t(x.direction === "today" ? "swDesk.asofToday"
          : x.direction === "past" ? "swDesk.asofPast"
            : "swDesk.asofFuture", { day: day(x.date) })}</p>
      <Strip items={[[t("swDesk.asofStatPeople"), x.headcount],
        [t("swDesk.asofStatBasic"), <Money key="b" value={x.basicBill}
          size="md" />],
        [t("swDesk.asofStatEos"), x.entitlement === null
          ? missingWord(x.missing)
          : <Money key="e" value={x.entitlement} size="md" />],
        [t("swDesk.asofStatLeave"), x.leaveValue === null
          ? missingWord(x.missing)
          : <Money key="l" value={x.leaveValue} size="md" />]]} />
      <section className={s.section} aria-label={t("swDesk.asofByDept")}>
        <h2 className={s.h2}>{t("swDesk.asofByDept")}</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t("swDesk.asofColDept")}</th>
              <th>{t("swDesk.asofColPeople")}</th></tr></thead>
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
        <p className={s.meta}>{t("swDesk.asofSince", { text: [
          x.joinedSince.length > 0 ? t("swDesk.asofJoined",
            { names: x.joinedSince.join(", ") }) : "",
          x.leftSince.length > 0 ? t("swDesk.asofLeft",
            { names: x.leftSince.join(", ") }) : ""]
          .filter((z) => z !== "").join(" ") })}</p>)}
      {x.direction === "future" && (
        <section className={s.section} aria-label={t("swDesk.asofEventsLabel")}>
          <h2 className={s.h2}>{t("swDesk.asofEventsTitle")}</h2>
          {x.events.length === 0 ? (
            <p className={s.muted}>{t("swDesk.asofEventsEmpty")}</p>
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
