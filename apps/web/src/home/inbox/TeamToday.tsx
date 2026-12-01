import type { MessageKey } from "../../i18n/t";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import type { TeamStatus } from "../../clock/team-status";
import { useLocale } from "../../i18n/LocaleProvider";
import { LinkItem } from "../../ui/RowLink";
import { teamTodayRows, type HomeTeamRow } from "./team-today";
import s from "./inbox.module.css";

/** The same status words as Attendance today and Team today. */
const WORD: Record<TeamStatus, [MessageKey, string]> = {
  in: ["swOkrOps.opsPresIn", "good"],
  late: ["swOkrOps.opsPresLate", "warn"],
  "on-leave": ["swOkrOps.opsPresLeave", "neutral"],
  "not-recorded": ["swOkrOps.opsPresNotYet", "neutral"],
  absent: ["swOkrOps.opsPresAbsent", "warn"],
};

/** E10: the manager's own people today, from the attendance record. */
export function TeamToday() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const rows = teamTodayRows(data, state);
  return (
    <section className={s.panel} aria-labelledby="team-today">
      <header className={s.head}>
        <h2 id="team-today" className={s.title}>{t("inbox.teamToday")}</h2>
        <a className={s.more} href={hrefOf("time-off", "team-today")}>
          {t("inbox.teamTodayAll")}</a>
      </header>
      {rows.length === 0 ? (
        <p className={s.empty}>{t("inbox.teamTodayEmpty")}</p>
      ) : (
        <ul className={s.list}>
          {rows.map((r) => (
            <TeamRow key={r.employeeId} r={r} />
          ))}
        </ul>
      )}
    </section>
  );
}

function TeamRow({ r }: { r: HomeTeamRow }) {
  const { t } = useLocale();
  const [key, tone] = WORD[r.status];
  const text = r.status === "in" ? t("swOkrOps.opsTeamInAt",
    { time: r.clockIn ?? "" }) : r.status === "late"
    ? t("swOkrOps.opsTeamLateAt", { time: r.clockIn ?? "" }) : t(key);
  return (
    <LinkItem className={s.row} href={hrefOf("people", r.employeeId)}>
      <div className={s.main}>
        <a className={s.what} href={hrefOf("people", r.employeeId)}>
          {r.name}
        </a>
        <span className={s.meta}>{r.title}</span>
      </div>
      <span className={s.status} data-tone={tone}>{text}</span>
    </LinkItem>
  );
}
