import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useTimeData } from "../../time/shared";
import b from "../../ui/button.module.css";
import { Card, KitIcon } from "../../ui/kit";
import { Check } from "../../ui/kit/icons";
import { bookings, intViews, nameOf } from "../log";
import { DAY_KEY, dayState, scheduleEnd, suggestSlots, type Slot }
  from "../slots";
import s from "./Scheduler.module.css";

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
  const { lang, t } = useLocale();
  const time = useTimeData();
  const [count, setCount] = useState(8);
  if (time === null) {
    return <p className={s.quiet} role="status">{t(
      "swRecruiting.schLoading")}</p>;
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
    <div className={s.wrap}>
      <p className={s.quiet}>
        {t("swRecruiting.schIntro", { count: p.panelIds.length,
          names: p.panelIds.map((id) => nameOf(data, id)).join(", "),
          minutes: data.recruiting.defaults.interviewMinutes,
          date: formatDate(end, lang) })}
      </p>
      {slots.length === 0 ? (
        <Card variant="tinted" tone="attention" pad="sm" informational>
          <p role="status" className={s.quiet}>{t("swRecruiting.schNoSlot",
            { date: formatDate(end, lang) })}</p>
        </Card>
      ) : (
        <ul className={s.slots} aria-label={t("swRecruiting.schSuggested")}>
          {slots.map((x) => {
            const on = chosen !== null && chosen.iso === x.iso &&
              chosen.time === x.time;
            return (
              <li key={`${x.iso}-${x.time}`}>
                <button type="button" className={s.slot} aria-pressed={on}
                  onClick={() => p.onPick(x)}>
                  {on && <KitIcon icon={Check} size={16} />}
                  {text(x)}{x.draft ? t("swRecruiting.schDraft") : ""}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {slots.length >= count && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setCount(count + 8)}>{t(
            "swRecruiting.schMore")}</button>
        </div>
      )}
      {chosen !== null && (
        <Card pad="sm" informational>
          <ul className={s.check} aria-label={t("swRecruiting.schCheck")}>
            {p.panelIds.map((id) => (
              <li key={id}>{t("swRecruiting.schDayOn", {
                name: nameOf(data, id), state: t(DAY_KEY[dayState(sch.rows,
                  id, chosen.iso)]), date: formatDate(chosen.iso, lang) })}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
