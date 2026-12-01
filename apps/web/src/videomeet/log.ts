import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { IntView } from "../recruiting/log";
import { liveVideo } from "./state";
import { REMINDER_KEYS, reminderAt, reminderState, type Moment,
  type ReminderKey, type ReminderState } from "./reminders";

/** One reminder as the demo's clock sees it. */
export interface ReminderRow {
  key: ReminderKey;
  at: Moment;
  state: ReminderState;
}

/** The reminders of one interview. `undoSeq` is the schedule's entry,
 * so the schedule can be taken back. */
export interface VideoView {
  scheduled: boolean;
  undoSeq: number | null;
  rows: ReminderRow[];
}

const NONE: VideoView = { scheduled: false, undoSeq: null, rows: [] };

/** The reminders of an interview that is still to happen and has a
 * link. The demo's now is its date and its clock time. */
export function remindersOf(d: DemoData, s: Pick<DemoState, "videoLog">,
  iv: IntView): VideoView {
  const mine = liveVideo(s).filter((e) => "interviewId" in e.op &&
    e.op.interviewId === iv.id);
  const set = mine.find((e) => e.op.kind === "remind-set");
  if (set === undefined || iv.status !== "booked" ||
    iv.meetingLink === "") {
    return NONE;
  }
  const now: Moment = { iso: d.hiring.asOf, time: d.clock.demoStart };
  return { scheduled: true, undoSeq: set.seq, rows: REMINDER_KEYS.map(
    (key): ReminderRow => {
      const at = reminderAt(iv.iso, iv.time, key,
        (x, n) => d.hiring.addDays(x, n));
      const sent = mine.some((e) => e.op.kind === "remind-sent" &&
        e.op.key === key);
      return { key, at, state: reminderState(at, now, sent) };
    }) };
}
