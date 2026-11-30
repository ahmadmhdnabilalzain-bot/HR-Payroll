import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { MeetingAction } from "./state";

/**
 * The audit line for each meeting action. It names the meeting by its
 * id and title, never the notes (notes may hold private remarks) and
 * never a person's reply note. Called with the state from before the
 * action, so a new meeting's id is the next number.
 */
export function meetingAudit(a: MeetingAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const id = a.type === "meeting-create"
    ? `MT-${String(s.meetings.seq).padStart(4, "0")}` : a.id;
  const old = s.meetings.items.find((x) => x.id === id);
  const title = a.type === "meeting-create" ? a.input.title
    : old?.title ?? id;
  const subject: AuditAddition["subject"] = { kind: "meeting", id,
    label: `Meeting ${id}: ${title}` };
  const what = `the meeting ${id}`;
  switch (a.type) {
    case "meeting-create": return make("time.meeting-scheduled", "time",
      subject, `${who} scheduled ${what} and invited ` +
      `${String(a.input.inviteeIds.length)} people.`);
    case "meeting-reply": return make("time.meeting-reply", "time",
      subject, `${who} ${a.reply === "accepted" ? "accepted"
        : a.reply === "declined" ? "declined"
          : "proposed another time for"} ${what}.`);
    case "meeting-reply-undo": return make("time.meeting-reply-undone",
      "time", subject, `${who} took back their reply to ${what}.`);
    case "meeting-take-time": return make("time.meeting-moved", "time",
      subject, `${who} moved ${what} to a time an invitee proposed.`);
    case "meeting-cancel": return make("time.meeting-cancelled", "time",
      subject, `${who} cancelled ${what}.`);
    case "meeting-minutes": return make("time.meeting-minutes", "time",
      subject, `${who} saved notes for ${what}; the Meeting assistant ` +
      `proposed ${String(a.minutes.tasks.length)} tasks by its rules.`);
    case "meeting-task-edit": return make("time.meeting-task-edited",
      "time", subject, `${who} edited a proposed task from ${what}.`);
    case "meeting-task-accept": return make("time.meeting-task-accepted",
      "time", subject, `${who} accepted a proposed task from ${what}; ` +
      `it became the task ${a.taskId}.`);
    case "meeting-task-skip": return make("time.meeting-task-skipped",
      "time", subject, `${who} set aside a proposed task from ${what}.`);
    case "meeting-task-undo": return make("time.meeting-task-undone",
      "time", subject, `${who} took back a decision on a proposed task ` +
      `from ${what}.`);
  }
}
