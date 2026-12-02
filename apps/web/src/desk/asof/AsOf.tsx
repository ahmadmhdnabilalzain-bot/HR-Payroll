import { useLocale } from "../../i18n/LocaleProvider";
import { useMemo, useState } from "react";
import { formatDate } from "../../i18n/format";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatTile } from "../../ui/kit";
import {
  CalendarDays, Landmark, Users, Wallet,
} from "../../ui/kit/icons";
import { demoCompany } from "../../tenant/company";
import { addDaysIso, useDeskLite } from "../ctx";
import { Basis, Page } from "../ui";
import s from "../desk.module.css";
import own from "./AsOf.module.css";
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
      <p role="status" className={own.meta}>
        {t(x.direction === "today" ? "swDesk.asofToday"
          : x.direction === "past" ? "swDesk.asofPast"
            : "swDesk.asofFuture", { day: day(x.date) })}</p>
      <ul className={own.totals}>
        <li><StatTile flat icon={Users} label={t("swDesk.asofStatPeople")}
          value={x.headcount} /></li>
        <li><StatTile flat icon={Wallet}
          label={t("swDesk.asofStatBasic")}
          value={<Money value={x.basicBill} size="md" />} /></li>
        <li><StatTile flat icon={Landmark}
          label={t("swDesk.asofStatEos")}
          value={x.entitlement === null
            ? missingWord(x.missing)
            : <Money value={x.entitlement} size="md" />} /></li>
        <li><StatTile flat icon={CalendarDays}
          label={t("swDesk.asofStatLeave")}
          value={x.leaveValue === null
            ? missingWord(x.missing)
            : <Money value={x.leaveValue} size="md" />} /></li>
      </ul>
      <Card as="section" informational ariaLabel={t("swDesk.asofByDept")}>
        <SectionHeader title={t("swDesk.asofByDept")} />
        <div className={own.tableWrap}>
          <table className={own.table}>
            <thead><tr><th>{t("swDesk.asofColDept")}</th>
              <th>{t("swDesk.asofColPeople")}</th></tr></thead>
            <tbody>
              {x.byDept.map((r) => (
                <tr key={r.departmentId}><td>{r.name}</td>
                  <td>{r.count}</td></tr>))}
            </tbody>
          </table>
        </div>
      </Card>
      {x.direction === "past" && (x.joinedSince.length > 0 ||
        x.leftSince.length > 0) && (
        <p className={own.meta}>{t("swDesk.asofSince", { text: [
          x.joinedSince.length > 0 ? t("swDesk.asofJoined",
            { names: x.joinedSince.join(", ") }) : "",
          x.leftSince.length > 0 ? t("swDesk.asofLeft",
            { names: x.leftSince.join(", ") }) : ""]
          .filter((z) => z !== "").join(" ") })}</p>)}
      {x.direction === "future" && (
        <Card as="section" informational
          ariaLabel={t("swDesk.asofEventsLabel")}>
          <SectionHeader title={t("swDesk.asofEventsTitle")} />
          {x.events.length === 0 ? (
            <p className={own.muted}>{t("swDesk.asofEventsEmpty")}</p>
          ) : (
            <ul className={own.events}>
              {x.events.map((e) => (
                <li key={`${e.date}-${e.employeeId}-${e.kind}`}
                  className={own.event}>{day(e.date)}: {e.text}</li>))}
            </ul>)}
        </Card>)}
      <Basis>{NOTE_PAY} {NOTE_ENGINE}</Basis>
    </Page>
  );
}
