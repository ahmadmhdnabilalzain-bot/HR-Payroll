import { DateField } from "../people/DateField";
import {
  DAY_FROM,
  DAY_TO,
  DURATIONS,
  REMINDERS,
  REPEATS,
  minutesOf,
  timeOf,
  type MeetingInput,
  type Repeat,
} from "./model";
import type { Say } from "./words";
import s from "./meetings.module.css";

type Slot = Pick<MeetingInput, "date" | "time" | "durationMin" |
  "remindMin" | "repeat">;

/** Half-hour start times through the working day. */
const TIMES: string[] = [];
for (let t = minutesOf(DAY_FROM) ?? 0; t <= (minutesOf(DAY_TO) ?? 0);
  t += 30) TIMES.push(timeOf(t));

/** Date, start time, length, reminder and repeat. */
export function SlotPicker(p: { say: Say; today: string; value: Slot;
  onChange(v: Slot): void }) {
  const { say, value: v } = p;
  const set = (x: Partial<Slot>): void => p.onChange({ ...v, ...x });
  return (
    <div className={s.grid2}>
      <div className={s.field}>{say("form.f.date")}
        <DateField label={say("form.f.date")} value={v.date}
          min={p.today} max="2030-12-31" today={p.today}
          onChange={(date) => set({ date })} /></div>
      <label className={s.field}>{say("form.f.time")}
        <select value={v.time}
          onChange={(e) => set({ time: e.target.value })}>
          {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select></label>
      <label className={s.field}>{say("form.f.duration")}
        <select value={v.durationMin} onChange={(e) =>
          set({ durationMin: Number(e.target.value) })}>
          {DURATIONS.map((n) => <option key={n} value={n}>
            {say("core.minutes", { n })}</option>)}
        </select></label>
      <label className={s.field}>{say("form.f.remind")}
        <select value={v.remindMin} onChange={(e) =>
          set({ remindMin: Number(e.target.value) })}>
          {REMINDERS.map((n) => <option key={n} value={n}>
            {say(`core.remind.${String(n)}`)}</option>)}
        </select></label>
      <label className={s.field}>{say("form.f.repeat")}
        <select value={v.repeat} onChange={(e) =>
          set({ repeat: e.target.value as Repeat })}>
          {REPEATS.map((r) => <option key={r} value={r}>
            {say(`core.repeat.${r}`)}</option>)}
        </select></label>
    </div>
  );
}
