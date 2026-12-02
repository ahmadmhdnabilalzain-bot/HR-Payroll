import { audit, type AuditDef } from "../kernel/define";
import { keyOf } from "./model";
import type { LearnAction } from "./state";
import { learnView } from "./store";

/** The line's words when a decline was given a reason (never the text). */
const GIVEN = " A reason was given.";

/**
 * One audit line per Learning action. The trail is read by the IT
 * manager, so a line names the course and what was done, never a score,
 * a decline reason, a file name or a person's name: the person is the
 * subject's id, so HR's own history finds the line. An undo is its own
 * line (the trail is append only). Nothing here is pay.
 */
const TYPES: Record<LearnAction["type"], true> = { "learn-log": true,
  "learn-unlog": true };

export const learnAudit = (): AuditDef => audit<LearnAction>(TYPES,
  (a, c) => {
    const view = learnView(c.d, c.s);
    const title = (id: string): string => view.course(id)?.title.en ?? id;
    const item = (personId: string, courseId: string) => ({ kind: "course",
      id: keyOf(personId, courseId), type: "learning", personId,
      label: title(courseId) });
    if (a.type === "learn-unlog") {
      const e = c.s.learnLog.find((x) => x.seq === a.seq);
      return e === undefined ? null : c.make("people.learning-step-undone",
        "people", { kind: "learning", id: String(e.seq),
          label: "Learning" }, `${c.who} took back a learning step.`);
    }
    const e = a.event;
    switch (e.kind) {
      case "assign": {
        const n = e.personIds.length;
        const what = e.pathId === null ? title(e.courseIds[0] ?? "")
          : view.path(e.pathId)?.title.en ?? "a learning path";
        return c.make("people.learning-assigned", "people", { kind: "course",
          id: e.pathId ?? e.courseIds[0] ?? "", label: what,
          ...(n === 1 ? { personId: e.personIds[0] ?? null } : {}) },
        `${c.who} assigned ${what} to ${String(n)} ${n === 1 ? "person"
          : "people"} (${e.scope}), due ${e.dueOn}.`);
      }
      case "enrol": return c.make("people.learning-enrolled", "people",
        item(e.by, e.courseId), `${c.who} enrolled on ${
          title(e.courseId)}.`);
      case "claim": return c.make("people.learning-completion-sent",
        "people", item(e.by, e.courseId), `${c.who} marked ${
          title(e.courseId)} complete and attached proof.`);
      case "decide": return c.make(e.decision === "confirm"
        ? "people.learning-confirmed" : "people.learning-declined", "people",
      item(e.personId, e.courseId), `${c.who} ${e.decision === "confirm"
        ? "confirmed" : "declined"} a completion of ${
        title(e.courseId)}.${e.decision === "decline" ? GIVEN : ""}`);
      case "cert": return c.make("people.learning-certificate-added",
        "people", { kind: "certificate", id: `cert-${String(c.s.nextLearn)}`,
          label: e.title, personId: e.personId },
        `${c.who} added a certificate record: ${e.title}.`);
      case "nudge": return c.make("people.learning-nudged", "people",
        item(e.personId, e.courseId), `${c.who} queued a reminder about ${
          title(e.courseId)} to the in-app inbox.`);
    }
  });
