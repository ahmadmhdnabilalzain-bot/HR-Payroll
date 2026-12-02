import { useState, type ReactNode } from "react";
import { dayCountVars } from "../people/words";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { annualNow, personFor, requestRows } from "../demo/time-off";
import {
  formatLongDay,
  formatMonthName,
} from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import { AskField } from "../shell/AskField";
import { EverydayTiles } from "../ui/EverydayTiles";
import { ClockCard } from "../clock/ClockCard";
import { TodayMeetings } from "../meetings/TodayMeetings";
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
      <PageHead title={slip?.held != null ? t("home.selfHeld", { month })
        : t("home.selfPay", { month })}
        crumbs={[{ label: t("home.crumbHome"), href: "#/home" }]}
        meta={<p className={s.date}>
          {t("home.dateLine", { date: formatLongDay(cal.asOf, lang),
            company: data.companyName[lang] })}
        </p>} />
      {p.above}
      <HoursBelow />
      <div className={s.cards}>
        <section className={s.card} aria-labelledby="self-net">
          <h2 id="self-net" className={s.label}>{t("home.selfNet")}</h2>
          {slip !== null && <Money value={slip.netFils} size="hero" />}
          <p className={s.meta}>
            {t("home.arrives", { month })}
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
      <Card as="section" container pad="md" labelledBy="self-jobs"
        className={s.jobs}>
        <SectionHeader id="self-jobs" level={2}
          title={t("home.jobsTitle")} />
        <EverydayTiles />
        <AskField />
      </Card>
      <ClockCard />
      <TodayMeetings />
      <nav aria-label={t("inbox.todayAtWork")}>
        <Card container pad="md" className={s.jobs}>
          <SectionHeader level={2} title={t("inbox.todayAtWork")} />
          <div className={s.links}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("me", "schedule")}>{t("inbox.mySchedule")}</a>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("me", "tasks")}>{t("inbox.myTasks")}</a>
          </div>
        </Card>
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
