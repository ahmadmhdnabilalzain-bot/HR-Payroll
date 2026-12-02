import { demoLabel, type DemoLabelKey } from "@payroll/demo-data";
/**
 * Meetings (LEDGER 24dd, 24dc): a person schedules a meeting with
 * colleagues from the portal. The app sends the invite (in-app bell and
 * a calendar entry); the call itself happens in the client's own tool,
 * whose link is a field on the meeting. After the meeting the organiser
 * or HR pastes notes and the Meeting assistant (rules, not AI) proposes
 * a summary, minutes and tasks (see assistant.ts).
 *
 * Dates are ISO days and times "HH:MM", local to the company. Nothing
 * here reads a clock: the caller passes the demo's today.
 */
export type Reply = "pending" | "accepted" | "declined" | "proposed";
export type Repeat = "none" | "weekly" | "fortnightly";

export interface Proposal { date: string; time: string }

export interface Invitee {
  personId: string;
  reply: Reply;
  /** ISO timestamp of the reply, or null while pending. */
  on: string | null;
  /** Another time suggested instead (reply "proposed"), else null. */
  proposal: Proposal | null;
  note: string;
}

export type TaskState = "proposed" | "accepted" | "skipped";

/** One task the assistant proposed from a line of the notes. */
export interface ProposedTask {
  /** `p<n>`: the line number of the notes it came from (1-based). */
  id: string;
  ownerId: string | null;
  title: string;
  /** ISO day, or null when the line named none. */
  due: string | null;
  state: TaskState;
  /** The shared task made when it was accepted, else null. */
  taskId: string | null;
  /** Which rule found it (`rules.ts` names, shown in "Rules used"). */
  rule: string;
}

export interface Minutes {
  /** The pasted or dictated notes, as typed. */
  notes: string;
  summary: string[];
  decisions: string[];
  open: string[];
  tasks: ProposedTask[];
  by: string;
  on: string;
}

/** A meeting's title in the language: a seeded title follows the demo
 * labels, a title the user typed is shown as it was written. */
export function meetingTitle(m: Meeting, lang: "en" | "ar"): string {
  return m.titleKey === undefined ? m.title : demoLabel(m.titleKey, lang);
}

export interface Meeting {
  id: string;
  title: string;
  /** Set on a seeded meeting: its title is a demo label (see
   * `meetingTitle`), so it follows the chosen language. */
  titleKey?: DemoLabelKey;
  agenda: string;
  organiserId: string;
  date: string;
  time: string;
  durationMin: number;
  /** The client's own call tool (https address), or "". */
  link: string;
  invitees: Invitee[];
  repeat: Repeat;
  /** A one-to-one: exactly one invitee, linked to the 1-on-1 brief. */
  oneOne: boolean;
  /** Minutes before the start a reminder is shown: 0, 15, 60, 1440. */
  remindMin: number;
  cancelled: { by: string; on: string } | null;
  minutes: Minutes | null;
  /** True when made in the demo (seeded meetings send no bell). */
  made: boolean;
  by: string;
  on: string;
}

export interface MeetingsSlice {
  meetings: { items: Meeting[]; seq: number };
}

export interface MeetingInput {
  title: string;
  agenda: string;
  organiserId: string;
  date: string;
  time: string;
  durationMin: number;
  link: string;
  inviteeIds: string[];
  repeat: Repeat;
  oneOne: boolean;
  remindMin: number;
}

export const DURATIONS: readonly number[] = [15, 30, 45, 60, 90, 120, 180];
export const REMINDERS: readonly number[] = [0, 15, 60, 1440];
export const REPEATS: readonly Repeat[] = ["none", "weekly", "fortnightly"];
export const MAX_INVITEES = 30;
export const MAX_TITLE = 100;
export const MAX_AGENDA = 1500;
export const MAX_NOTES = 8000;
/** Working hours the slot picker offers, "HH:MM". */
export const DAY_FROM = "07:00";
export const DAY_TO = "19:00";

export const idOf = (n: number): string =>
  `MT-${String(n).padStart(4, "0")}`;

const invitee = (personId: string, reply: Reply = "pending"): Invitee =>
  ({ personId, reply, on: reply === "pending" ? null : "2026-10-26T10:00",
    proposal: null, note: "" });

/** Three seeded meetings around the demo's today (27 Oct 2026). */
const SEED: Meeting[] = [
  { id: idOf(1), title: "Weekly team stand-up", titleKey: "meeting.standup",
    oneOne: false,
    agenda: "Open tasks this week.\nAnything blocked.\nCover for Thursday.",
    organiserId: "emp-016", date: "2026-10-27", time: "09:00",
    durationMin: 30, link: "https://meet.example.test/zarqan-standup",
    invitees: [invitee("emp-017", "accepted"), invitee("emp-018", "accepted"),
      invitee("emp-019", "accepted"), invitee("emp-020", "accepted")],
    repeat: "weekly", remindMin: 15, cancelled: null, minutes: null,
    made: false, by: "emp-016", on: "2026-10-20T09:00" },
  { id: idOf(2), title: "One-to-one: Arjun and Jose",
    titleKey: "meeting.oneOne", oneOne: true,
    agenda: "Goals for the quarter.\nTraining request.",
    organiserId: "emp-016", date: "2026-10-27", time: "14:00",
    durationMin: 30, link: "", invitees: [invitee("emp-017", "accepted")],
    repeat: "fortnightly", remindMin: 60, cancelled: null, minutes: null,
    made: false, by: "emp-016", on: "2026-10-13T11:00" },
  { id: idOf(3), title: "Payroll cut-off review", oneOne: false,
    agenda: "Late changes before cut-off.\nHeld lines.",
    organiserId: "emp-028", date: "2026-10-28", time: "10:00",
    durationMin: 45, link: "https://meet.example.test/zarqan-payroll",
    invitees: [invitee("emp-001", "accepted"), invitee("emp-016")],
    repeat: "none", remindMin: 60, cancelled: null, minutes: null,
    made: false, by: "emp-028", on: "2026-10-25T15:00" },
];

export const MEETINGS_INITIAL: MeetingsSlice = {
  meetings: { items: SEED, seq: SEED.length + 1 },
};

/** `HH:MM` as minutes after midnight, or null when malformed. */
export function minutesOf(time: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  return m === null ? null : Number(m[1]) * 60 + Number(m[2]);
}

export const timeOf = (mins: number): string =>
  `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${
    String(mins % 60).padStart(2, "0")}`;

/** End time "HH:MM" of a meeting that starts at `time`. */
export const endTime = (time: string, durationMin: number): string =>
  timeOf((minutesOf(time) ?? 0) + durationMin);

const dayNo = (iso: string): number =>
  Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10))) / 86400000;

export const isIsoDay = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** Does the meeting (or a repeat of it) fall on `day`? Cancelled: no. */
export function meetsOn(m: Meeting, day: string): boolean {
  if (m.cancelled !== null || day < m.date) return false;
  const n = dayNo(day) - dayNo(m.date);
  return m.repeat === "none" ? n === 0
    : n % (m.repeat === "weekly" ? 7 : 14) === 0;
}

/** Every person at the meeting: the organiser, then the invitees who
 * have not declined. */
export const attendees = (m: Meeting): string[] => [m.organiserId,
  ...m.invitees.filter((i) => i.reply !== "declined")
    .map((i) => i.personId)];

export const isIn = (m: Meeting, personId: string): boolean =>
  m.organiserId === personId ||
  m.invitees.some((i) => i.personId === personId);

/** The meetings that `personId` is part of on `day`, by start time. */
export const meetingsOn = (items: readonly Meeting[], personId: string,
  day: string): Meeting[] => items.filter((m) => isIn(m, personId) &&
  meetsOn(m, day)).sort((a, b) => a.time.localeCompare(b.time));

/** Two slots on one day overlap. */
export function overlaps(aTime: string, aMin: number, bTime: string,
  bMin: number): boolean {
  const a = minutesOf(aTime);
  const b = minutesOf(bTime);
  if (a === null || b === null) return false;
  return a < b + bMin && b < a + aMin;
}

/** Why a day and start time are refused for a meeting of that length:
 * "date" (not a day, or before today), "time" (outside the day's hours
 * or an end past midnight), or null. */
export function whyNotSlot(date: string, time: string, durationMin: number,
  today: string): "date" | "time" | null {
  if (!isIsoDay(date) || date < today) return "date";
  const at = minutesOf(time);
  if (at === null || time < DAY_FROM || time > DAY_TO ||
    at + durationMin > 24 * 60) return "time";
  return null;
}

/** Why a meeting input is refused (a stable code), or null. */
export function whyNotMeeting(i: MeetingInput, today: string): string | null {
  const title = i.title.trim();
  if (title.length < 3 || title.length > MAX_TITLE) return "title";
  if (i.agenda.length > MAX_AGENDA) return "agenda";
  const slot = DURATIONS.includes(i.durationMin)
    ? whyNotSlot(i.date, i.time, i.durationMin, today) : null;
  if (slot !== null) return slot;
  if (!DURATIONS.includes(i.durationMin)) return "duration";
  if (!REMINDERS.includes(i.remindMin)) return "reminder";
  if (!REPEATS.includes(i.repeat)) return "repeat";
  if (i.link !== "" && !/^https:\/\/[^\s]{3,190}$/.test(i.link)) {
    return "link";
  }
  const ids = new Set(i.inviteeIds);
  if (ids.size !== i.inviteeIds.length || ids.size < 1 ||
    ids.size > MAX_INVITEES || ids.has(i.organiserId)) return "people";
  if (i.oneOne && ids.size !== 1) return "oneone";
  return null;
}
