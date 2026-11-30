import {
  MAX_NOTES,
  idOf,
  whyNotMeeting,
  whyNotSlot,
  type Meeting,
  type MeetingInput,
  type MeetingsSlice,
  type Minutes,
  type ProposedTask,
  type Proposal,
  type Reply,
} from "./model";

/**
 * The reducer for meetings. A refusal returns the state as it was, so
 * no audit line is written for it. `by` is the signed-in person (the
 * caller reads it from the session); the organiser and HR work the
 * minutes, an invitee answers only for themself.
 */
export type MeetingAction =
  | { type: "meeting-create"; input: MeetingInput; by: string; on: string }
  | { type: "meeting-reply"; id: string; personId: string; by: string;
    reply: Exclude<Reply, "pending">; proposal: Proposal | null;
    note: string; on: string }
  | { type: "meeting-reply-undo"; id: string; personId: string;
    by: string }
  | { type: "meeting-take-time"; id: string; personId: string;
    by: string; on: string }
  | { type: "meeting-cancel"; id: string; by: string; on: string }
  | { type: "meeting-minutes"; id: string; minutes: Minutes }
  | { type: "meeting-task-edit"; id: string; task: string; by: string;
    title: string; ownerId: string | null; due: string | null }
  | { type: "meeting-task-accept"; id: string; task: string; by: string;
    taskId: string }
  | { type: "meeting-task-skip"; id: string; task: string; by: string }
  | { type: "meeting-task-undo"; id: string; task: string; by: string };

export const MEETING_ACTIONS = ["meeting-create", "meeting-reply",
  "meeting-reply-undo", "meeting-take-time", "meeting-cancel",
  "meeting-minutes", "meeting-task-edit", "meeting-task-accept",
  "meeting-task-skip", "meeting-task-undo"] as const;

type Host = MeetingsSlice & { role: string; readOnly: boolean };

const put = <S extends Host>(s: S, items: Meeting[], seq?: number): S =>
  ({ ...s, meetings: { items, seq: seq ?? s.meetings.seq } });

const swap = (xs: Meeting[], id: string, f: (m: Meeting) => Meeting):
  Meeting[] => xs.map((m) => m.id === id ? f(m) : m);

const clean = (t: string, max: number): string =>
  // eslint-disable-next-line no-control-regex
  t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim()
    .slice(0, max);

const withTask = (m: Meeting, task: string,
  f: (t: ProposedTask) => ProposedTask): Meeting =>
  m.minutes === null ? m : { ...m, minutes: { ...m.minutes,
    tasks: m.minutes.tasks.map((t) => t.id === task ? f(t) : t) } };

export function reduceMeetings<S extends Host>(s: S, a: MeetingAction): S {
  const { items, seq } = s.meetings;
  if (s.readOnly) return s;
  if (a.type === "meeting-create") {
    const i: MeetingInput = { ...a.input,
      title: clean(a.input.title, 100), agenda: a.input.agenda.trim(),
      link: a.input.link.trim() };
    if (i.organiserId !== a.by ||
      whyNotMeeting(i, a.on.slice(0, 10)) !== null) return s;
    return put(s, [...items, { id: idOf(seq), title: i.title,
      agenda: i.agenda, organiserId: i.organiserId, date: i.date,
      time: i.time, durationMin: i.durationMin, link: i.link,
      invitees: i.inviteeIds.map((personId) => ({ personId,
        reply: "pending", on: null, proposal: null, note: "" })),
      repeat: i.repeat, oneOne: i.oneOne, remindMin: i.remindMin,
      cancelled: null, minutes: null, made: true, by: a.by, on: a.on }],
    seq + 1);
  }
  const m = items.find((x) => x.id === a.id);
  if (m === undefined || m.cancelled !== null) return s;
  const works = (by: string): boolean =>
    by === m.organiserId || s.role === "hr";
  switch (a.type) {
    case "meeting-reply": {
      const who = m.invitees.find((x) => x.personId === a.personId);
      if (who === undefined || a.by !== a.personId) return s;
      if (a.reply === "proposed" && (a.proposal === null ||
        whyNotSlot(a.proposal.date, a.proposal.time, m.durationMin,
          a.on.slice(0, 10)) !== null)) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x,
        invitees: x.invitees.map((i) => i.personId !== a.personId ? i
          : { ...i, reply: a.reply, on: a.on, note: clean(a.note, 300),
            proposal: a.reply === "proposed" ? a.proposal : null }) })));
    }
    case "meeting-reply-undo":
      if (a.by !== a.personId) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x,
        invitees: x.invitees.map((i) => i.personId !== a.personId ? i
          : { ...i, reply: "pending", on: null, proposal: null,
            note: "" }) })));
    case "meeting-take-time": {
      const who = m.invitees.find((x) => x.personId === a.personId);
      if (who?.proposal == null || a.by !== m.organiserId) return s;
      const to = who.proposal;
      if (whyNotSlot(to.date, to.time, m.durationMin,
        a.on.slice(0, 10)) !== null) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, date: to.date,
        time: to.time, invitees: x.invitees.map((i) =>
          i.personId === a.personId ? { ...i, reply: "accepted",
            proposal: null, on: a.on }
            : { ...i, reply: "pending", on: null, proposal: null }) })));
    }
    case "meeting-cancel":
      return works(a.by) ? put(s, swap(items, a.id, (x) => ({ ...x,
        cancelled: { by: a.by, on: a.on } }))) : s;
    case "meeting-minutes":
      if (!works(a.minutes.by) || a.minutes.notes.length > MAX_NOTES ||
        m.minutes?.tasks.some((t) => t.state === "accepted") === true) {
        return s;
      }
      return put(s, swap(items, a.id, (x) => ({ ...x,
        minutes: a.minutes })));
    case "meeting-task-edit": {
      const title = clean(a.title, 120);
      if (title.length < 3 || !works(a.by)) return s;
      return put(s, swap(items, a.id, (x) => withTask(x, a.task, (t) =>
        t.state === "proposed" ? { ...t, title, ownerId: a.ownerId,
          due: a.due } : t)));
    }
    case "meeting-task-accept":
      if (!works(a.by)) return s;
      return put(s, swap(items, a.id, (x) => withTask(x, a.task, (t) =>
        t.state === "proposed" && t.ownerId !== null && t.due !== null
          ? { ...t, state: "accepted", taskId: a.taskId } : t)));
    case "meeting-task-skip":
      if (!works(a.by)) return s;
      return put(s, swap(items, a.id, (x) => withTask(x, a.task, (t) =>
        t.state === "proposed" ? { ...t, state: "skipped" } : t)));
    case "meeting-task-undo":
      if (!works(a.by)) return s;
      return put(s, swap(items, a.id, (x) => withTask(x, a.task, (t) =>
        t.state === "proposed" ? t : { ...t, state: "proposed",
          taskId: null })));
  }
}
