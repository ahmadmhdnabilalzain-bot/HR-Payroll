import { use, type ReactNode } from "react";
import { loadTimeSource } from "../demo/data/time-load";
import { useDemo } from "../demo/state";
import { personFor, requestRows, visibleIds } from "../demo/time-off";
import { formatLongDay } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { TodayMeetings } from "../meetings/TodayMeetings";
import { managerDecisions, managerHeadline } from "./board/decisions";
import { HomeBoard } from "./board/HomeBoard";
import { Inbox } from "./inbox/Inbox";
import { TeamToday } from "./inbox/TeamToday";
import { RequestList } from "./RequestList";
import h from "./Home.module.css";
import s from "./Self.module.css";

/**
 * The team manager's Home: what waits for their decision (the headline
 * and the cards, one count with the rail badges), then their team's
 * booked and waiting leave from today on. No company pay figures.
 */
export function ManagerHome(p: { above?: ReactNode } = {}) {
  // The overtime and crew counts read the Time data: wait for it, so
  // the headline never reads a decision as none while it loads.
  use(loadTimeSource());
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const head = managerHeadline(managerDecisions(data, state));
  const me = personFor(data, "manager");
  const asOf = data.payCalendar().asOf;
  const team = new Set(visibleIds(data, state).filter((id) => id !== me));
  const rows = requestRows(data, state);
  const waiting = rows.filter((r) => r.state === "waiting" &&
    r.approverId === me);
  const teamLeave = rows.filter((r) => team.has(r.employeeId) &&
    r.endDate >= asOf && (r.state === "booked" || (r.state === "waiting" &&
      r.approverId !== me)));
  const n = waiting.length;
  return (
    <div className={s.page}>
      <header className={s.lead}>
        <p className={s.date}>
          {t("home.dateLine", { date: formatLongDay(asOf, lang),
            company: data.companyName[lang] })}
        </p>
        <h1 key={head.count} className={s.sentence}>
          {t(head.key, { count: head.count })}
        </h1>
      </header>
      {p.above}
      <HomeBoard />
      <div className={h.grid}>
        <RequestList title={t("home.teamWaiting")} rows={waiting} showName
          empty={t("home.teamNone")} />
        <TeamToday />
      </div>
      <RequestList title={t("home.teamLeave")} rows={teamLeave} showName
        empty={t(n === 0 ? "home.teamLeaveEmpty"
          : "home.teamLeaveEmptyOther")} />
      <TodayMeetings />
      <Inbox />
    </div>
  );
}
