import { meetingsWeek } from "../desk/week/model";
import s from "../desk/desk.module.css";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { RowChevron, RowLink } from "../ui/RowLink";
import { Empty } from "../ui/templates";
import { useWords } from "./words";

/**
 * "Meetings and minutes" on My week: the person's meetings Monday to
 * Friday with a link to each (and its minutes), and the minutes saved
 * for meetings they are in, with the decisions and tasks accepted.
 */
export function WeekMeetings(p: { monday: string; me: string }) {
  const w = useWords();
  const { lang } = useLocale();
  const { state } = useDemo();
  const { days, saved } = meetingsWeek(state.meetings.items, p.me,
    p.monday);
  return (
    <section className={s.section} aria-label={w("today.week.title")}
      data-week-meetings>
      <h2 className={s.h2}>{w("today.week.title")}</h2>
      {days.length === 0 ? <p className={s.meta}>{w("today.week.none")}</p>
        : (
          <ul className={s.list}>
            {days.map((x) => (
              <li key={`${x.date}:${x.meeting.id}`}>
                <RowLink className={s.card}
                  href={hrefOf("meetings", x.meeting.id)}>
                  <span className={s.cardTitle}>{x.meeting.title}</span>
                  <span className={s.meta}>
                    {formatDayMonth(x.date, lang)}, {x.meeting.time}
                    {x.meeting.minutes !== null &&
                      ` · ${w("today.week.minutes")}`}</span>
                  <RowChevron />
                </RowLink>
              </li>))}
          </ul>)}
      <h3 className={s.meta}>{w("today.week.saved")}</h3>
      {saved.length === 0 ? <Empty compact
        title={w("today.week.noMinutes")} /> : (
        <ul className={s.list}>
          {saved.map((m) => (
            <li key={m.id}>
              <RowLink className={s.card} href={hrefOf("meetings", m.id)}>
                <span className={s.cardTitle}>{m.title}</span>
                <span className={s.meta}>{w("today.week.counts", {
                  d: m.minutes?.decisions.length ?? 0,
                  t: m.minutes?.tasks.filter((t) => t.state === "accepted")
                    .length ?? 0 })}</span>
                <RowChevron />
              </RowLink>
            </li>))}
        </ul>)}
    </section>
  );
}
