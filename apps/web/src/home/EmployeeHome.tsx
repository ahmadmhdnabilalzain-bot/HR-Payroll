import { useState, type ReactNode } from "react";
import { dayCountVars } from "../people/words";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { annualNow, personFor, requestRows } from "../demo/time-off";
import {
  formatDayMonth,
  formatLongDay,
  formatMonthName,
} from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { Ask, EverydayTiles } from "../shell/stubs-ws3";
import { ClockCard } from "../clock/ClockCard";
import { HoursBelow } from "../hrflags/Short";
import { Inbox } from "./inbox/Inbox";
import { RequestSheet } from "../timeoff/RequestSheet";
import { OtherRequests } from "./OtherRequests";
import { RequestList } from "./RequestList";
import s from "./Self.module.css";

/**
 * The employee's Home: their own next payday and net pay with the
 * payslip one tap away, their annual leave left, and Request leave
 * inline. No company figures.
 */
export function EmployeeHome(p: { above?: ReactNode } = {}) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const [asking, setAsking] = useState(false);
  const me = personFor(data, "employee");
  const slip = data.people.payslip(me);
  const cal = data.payCalendar();
  const month = formatMonthName(data.headline().runMonth, lang);
  const balance = annualNow(data, state, me);
  const mine = requestRows(data, state).filter((r) => r.employeeId === me);
  return (
    <div className={s.page}>
      <header className={s.lead}>
        <p className={s.date}>
          {t("home.dateLine", { date: formatLongDay(cal.asOf, lang),
            company: data.companyName[lang] })}
        </p>
        <h1 className={s.sentence}>
          {slip?.held != null ? t("home.selfHeld", { month })
            : t("home.selfPay", { month,
              date: formatDayMonth(cal.payday, lang) })}
        </h1>
      </header>
      {p.above}
      <HoursBelow />
      <div className={s.cards}>
        <section className={s.card} aria-labelledby="self-net">
          <h2 id="self-net" className={s.label}>{t("home.selfNet")}</h2>
          {slip !== null && <Money value={slip.netFils} size="hero" />}
          <p className={s.meta}>
            {t("home.arrives", { date: formatDayMonth(cal.payday, lang) })}
          </p>
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("people", me, "payslip")}>
            {t("home.openPayslip")}
          </a>
        </section>
        <section className={s.card} aria-labelledby="self-leave">
          <h2 id="self-leave" className={s.label}>{t("home.leaveLeft")}</h2>
          <p className={s.big}>
            {balance === null ? t("timeoff.notJoined")
              : t("timeoff.annualLeft",
              dayCountVars(balance.availableDays, lang))}
          </p>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setAsking(true)}>{t("home.requestLeave")}</button>
        </section>
      </div>
      <section className={s.tiles} aria-labelledby="self-jobs">
        <h2 id="self-jobs" className={s.label}>{t("home.jobsTitle")}</h2>
        <EverydayTiles tiles={[
          { id: "payslips", label: t("home.tilePayslips"),
            href: hrefOf("me", "payslips") },
          { id: "leave", label: t("home.tileLeave"),
            href: hrefOf("me", "leave") },
          { id: "expenses", label: t("home.tileExpenses"),
            href: hrefOf("me", "expenses") },
          { id: "documents", label: t("home.tileDocuments"),
            href: hrefOf("me", "documents") },
          { id: "sign", label: t("home.tileSign"),
            href: hrefOf("me", "sign") },
          { id: "help", label: t("home.tileHelp"),
            href: hrefOf("me", "help") }]} />
        <Ask placeholder={t("home.askPlaceholder")} />
      </section>
      <ClockCard />
      <nav className={s.card} aria-label={t("inbox.todayAtWork")}>
        <h2 className={s.label}>{t("inbox.todayAtWork")}</h2>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("me", "schedule")}>{t("inbox.mySchedule")}</a>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("me", "tasks")}>{t("inbox.myTasks")}</a>
      </nav>
      <RequestSheet open={asking} onClose={() => setAsking(false)}
        onSent={() => undefined} from={[20, 21]} />
      <RequestList title={t("home.myRequests")} rows={mine}
        empty={t("timeoff.requestsEmpty")} />
      <OtherRequests />
      <Inbox />
    </div>
  );
}
