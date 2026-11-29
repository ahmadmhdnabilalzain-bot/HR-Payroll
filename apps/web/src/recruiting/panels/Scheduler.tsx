import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useTimeData } from "../../time/shared";
import b from "../../ui/button.module.css";
import { bookings, intViews, nameOf } from "../log";
import { DAY_WORD, dayState, scheduleEnd, suggestSlots, type Slot }
  from "../slots";
import s from "../recruiting.module.css";

/**
 * Interview slots for a panel, from the people's own schedules. The
 * earliest slots where everyone is on a day shift and not booked
 * elsewhere; pick one. The roster week may still be a draft, and the
 * schedule ends on a date: both are said, nothing is invented.
 */
export function Scheduler(p: { panelIds: readonly string[];
  /** An interview being moved: its own booking does not block it. */
  excludeId?: string | undefined;
  picked: Slot | null; onPick(slot: Slot): void }) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const time = useTimeData();
  const [count, setCount] = useState(8);
  if (time === null) {
    return <p className={s.quiet} role="status">Loading the calendars.</p>;
  }
  const sch = time.schedule;
  const own = p.excludeId === undefined ? undefined
    : intViews(data, state).find((i) => i.id === p.excludeId);
  const booked = bookings(data, state).filter((x) => own === undefined ||
    !(x.iso === own.iso && x.time === own.time &&
      own.panelIds.includes(x.personId)));
  const slots = suggestSlots({ panelIds: p.panelIds, rows: sch.rows,
    weeks: sch.weeks, booked, times: data.recruiting.daySlots,
    minutes: data.recruiting.defaults.interviewMinutes,
    fromIso: data.hiring.addDays(data.hiring.asOf, 1), count });
  const end = scheduleEnd(sch.rows);
  const chosen = p.picked;
  const text = (x: Slot): string => `${formatDate(x.iso, lang)}, ${x.time}`;
  return (
    <div className={s.group}>
      <p className={s.quiet}>
        Slots where {p.panelIds.map((id) => nameOf(data, id)).join(", ")}
        {p.panelIds.length === 1 ? " is" : " are all"} on a day shift,
        not on leave, a rest day or a holiday, and not booked elsewhere.
        {` ${data.recruiting.defaults.interviewMinutes} minutes each. `}
        The schedule runs to {formatDate(end, lang)}.
      </p>
      {slots.length === 0 ? (
        <p className={s.warn} role="status">No slot is free for everyone
          before {formatDate(end, lang)}. There is no schedule after that
          date. Remove a panel member or ask them to free a time.</p>
      ) : (
        <ul className={s.slots} aria-label="Suggested slots">
          {slots.map((x) => (
            <li key={`${x.iso}-${x.time}`}>
              <button type="button" className={s.slot}
                aria-pressed={chosen !== null && chosen.iso === x.iso &&
                  chosen.time === x.time} onClick={() => p.onPick(x)}>
                {text(x)}{x.draft ? " (draft roster)" : ""}
              </button>
            </li>
          ))}
        </ul>
      )}
      {slots.length >= count && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setCount(count + 8)}>Show more slots</button>
        </div>
      )}
      {chosen !== null && (
        <ul className={s.quiet} aria-label="Calendar check">
          {p.panelIds.map((id) => (
            <li key={id}>{nameOf(data, id)}: {DAY_WORD[dayState(sch.rows,
              id, chosen.iso)]} on {formatDate(chosen.iso, lang)}.</li>
          ))}
        </ul>
      )}
    </div>
  );
}
