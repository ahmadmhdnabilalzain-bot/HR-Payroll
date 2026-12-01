import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { VideoAction } from "./state";

/** The trail line for a video-link step: who, and which interview. The
 * link itself is never written to the trail (as in recruiting). An
 * undo is its own line; the trail is append only. */
export function videoAudit(a: VideoAction, c: AuditCtx): AuditAddition | null {
  const op = a.op;
  const iv = (id: string): AuditAddition["subject"] => ({ kind: "interview",
    id, type: "rec-interview", label: `Interview ${id}` });
  if (op.kind === "undo") {
    const e = c.s.videoLog.find((x) => x.seq === op.of);
    if (e === undefined || !("interviewId" in e.op)) return null;
    return c.make("people.video-undone", "people", iv(e.op.interviewId),
      `${c.who} took back a video-link step.`);
  }
  if (op.kind === "connector") {
    return c.make("people.video-link-connector", "people",
      iv(op.interviewId), `${c.who} made a video link with the Demo ` +
      `meeting connector for interview ${op.interviewId}.`);
  }
  if (op.kind === "remind-set") {
    return c.make("people.video-reminders-set", "people",
      iv(op.interviewId), `${c.who} scheduled two reminders, 24 hours ` +
      `and 15 minutes before interview ${op.interviewId}. Recorded in ` +
      "the demo only.");
  }
  return c.make("people.video-reminder-sent", "people", iv(op.interviewId),
    `${c.who} recorded a reminder as sent in the demo for interview ` +
    `${op.interviewId}. Nothing was sent outside the demo.`);
}
