import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import s from "../home/Self.module.css";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { meId } from "./access";
import { endTime, meetingsOn, meetingTitle } from "./model";
import { useLocale } from "../i18n/LocaleProvider";
import { useWords } from "./words";

/**
 * Today's meetings for the signed-in person, on both Homes: the time,
 * the title, Join when the meeting holds a link, and a row link to the
 * meeting. With none, a link to schedule one.
 */
export function TodayMeetings() {
  const w = useWords();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const me = meId(data, state);
  const rows = meetingsOn(state.meetings.items, me, data.payCalendar().asOf);
  return (
    <section className={s.list} aria-label={w("today.title")}
      data-today-meetings>
      <h2 className={s.listTitle}>{w("today.title")}</h2>
      {rows.length === 0 ? <p className={s.empty}>{w("today.none")}</p> : (
        <ul className={s.rows}>
          {rows.map((m) => (
            <LinkItem key={m.id} href={hrefOf("meetings", m.id)}
              className={s.row}
              label={w("today.open", { title: meetingTitle(m, lang) })}
              data-meeting-row={m.id}>
              <div className={s.rowMain}>
                <span className={s.rowTitle}>{meetingTitle(m, lang)}</span>
                <span className={s.meta}>{w("today.time", {
                  from: m.time, to: endTime(m.time, m.durationMin) })}</span>
              </div>
              {m.link !== "" && (
                <div className={s.rowActions}>
                  <a className={`${b.btn} ${b.secondary}`} href={m.link}
                    target="_blank" rel="noopener noreferrer"
                    data-meeting-join>{w("today.join")}</a>
                </div>
              )}
            </LinkItem>
          ))}
        </ul>
      )}
      <a className={`${b.btn} ${b.secondary}`} data-schedule-link
        href={hrefOf("meetings", "new")}>{w("today.schedule")}</a>
    </section>
  );
}
