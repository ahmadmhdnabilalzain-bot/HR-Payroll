import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { LinkItem } from "../ui/RowLink";
import p from "../people/page.module.css";
import s from "../timeoff/timeoff.module.css";
import { mayRead, meId } from "./access";
import { isIn, meetingTitle, meetsOn, type Meeting } from "./model";
import { useWords } from "./words";

/** The meetings in a month of the people shown, one line a day. */
export function monthMeetings(items: readonly Meeting[],
  visible: ReadonlySet<string>, days: readonly string[]):
  { day: string; m: Meeting }[] {
  const some = items.filter((m) => [...visible].some((id) => isIn(m, id)));
  return days.flatMap((day) => some.filter((m) => meetsOn(m, day))
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((m) => ({ day, m })));
}

/**
 * "Meetings this month" under the team calendar: day, time and title,
 * each a link to the meeting. Only the meetings the viewer may read.
 */
export function MonthMeetings(p0: { days: string[];
  visible: ReadonlySet<string> }) {
  const w = useWords();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const me = meId(data, state);
  const rows = monthMeetings(state.meetings.items, p0.visible, p0.days)
    .filter((x) => mayRead(state, me, x.m));
  return (
    <section aria-label={w("today.cal.title")} data-month-meetings>
      <h3 className={p.sectionTitle}>{w("today.cal.title")}</h3>
      {rows.length === 0 ? <p className={p.empty}>{w("today.cal.none")}</p>
        : (
          <ul className={s.offList}>
            {rows.map((x) => (
              <LinkItem key={`${x.day}:${x.m.id}`} className={s.offItem}
                href={hrefOf("meetings", x.m.id)}>
                <span className={s.offName}>{meetingTitle(x.m, lang)}</span>
                <span className={s.offWhen}>
                  {formatDayMonth(x.day, lang)}, {x.m.time}</span>
              </LinkItem>))}
          </ul>)}
    </section>
  );
}
