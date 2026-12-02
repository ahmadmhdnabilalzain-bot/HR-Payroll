import { hrefOf } from "../demo/route";
import { attendees, meetingsOn, meetingTitle, type Meeting }
  from "./model";
import { sayIn } from "./words";

export interface FeedEntry { day: string; label: string; href: string }

/** The person's meetings in a month (`YYYY-MM`) as calendar entries,
 * each linking to the meeting. */
export function feedEntries(items: readonly Meeting[], me: string,
  month: string, lang: "en" | "ar"): FeedEntry[] {
  const say = sayIn(lang);
  const days = Array.from({ length: 31 }, (_, i) =>
    `${month}-${String(i + 1).padStart(2, "0")}`)
    .filter((d) => !Number.isNaN(Date.parse(d)) &&
      d.slice(0, 7) === month);
  return days.flatMap((day) => meetingsOn(items, me, day)
    .filter((m) => attendees(m).includes(me)).map((m) => ({
    day, href: hrefOf("meetings", m.id),
    label: `${say("today.feed", { title: meetingTitle(m, lang) })}, ` +
      `${m.time}` })));
}
