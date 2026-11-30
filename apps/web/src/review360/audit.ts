import { audit } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx, AuditDef } from "../kernel/define";
import type { R360Action, R360Event } from "./state";
import { sourceFor } from "./source";
import { cyclesOf } from "./view";

/**
 * One audit line per 360 or nine-box step. A line says who did what
 * to whose feedback or placement and never a score, a comment, a box
 * or a reason: the trail is read by roles (IT) that may not read any
 * of it. A sent answer names the rater, as HR chose them, and nothing
 * of what they said. An undo is its own line (the trail is append
 * only).
 */
const TYPES = { "r360-log": true, "r360-unlog": true } as const;

type Subject = AuditAddition["subject"];

export const r360Audit = (): AuditDef => audit<R360Action>(TYPES,
  (a, c) => {
    const e = a.type === "r360-unlog"
      ? c.s.r360Log.find((x) => x.seq === a.seq) : a.event as R360Event;
    return e === undefined ? null : lineFor(e, c,
      a.type === "r360-unlog");
  });

function lineFor(e: R360Event, c: AuditCtx, undo: boolean)
  : AuditAddition {
  const name = (id: string): string => c.d.people.person(id)?.name.en
    ?? id;
  const cycles = cyclesOf(sourceFor(c.d, c.s));
  const cycle = (id: string, label?: string): Subject => ({
    kind: "review360", id, label: label ?? cycles.find((x) =>
      x.id === id)?.name ?? "360 feedback" });
  const about = (cycleId: string, id: string): Subject => ({
    ...cycle(cycleId), id: `${cycleId}:${id}`, personId: id });
  const box = (apprId: string, id: string | null): Subject => ({
    kind: "nine-box", id: id === null ? apprId : `${apprId}:${id}`,
    label: id === null ? "Nine-box" : `Nine-box, ${name(id)}`,
    ...(id === null ? {} : { personId: id }) });
  const m = (code: string, subject: Subject, text: string)
    : AuditAddition => c.make(`people.${code}${undo ? "-undone" : ""}`,
    "people", subject, undo ? `${c.who} took back a step: ${text}`
      : `${c.who} ${text}`);
  switch (e.kind) {
    case "open": return m("360-opened", cycle(e.cycleId, e.name),
      `opened ${e.name} for ${String(e.subjectIds.length)} people.`);
    case "suggest": return m("360-rater-suggested",
      about(e.cycleId, e.subjectId),
      `suggested a rater for ${name(e.subjectId)}.`);
    case "pick": return m("360-rater-chosen",
      about(e.cycleId, e.subjectId), `chose ${name(e.raterId)} to give ` +
      `feedback on ${name(e.subjectId)}.`);
    case "confirm": return m("360-rater-confirmed",
      about(e.cycleId, e.subjectId), `confirmed ${name(e.raterId)} as a ` +
      `rater for ${name(e.subjectId)}.`);
    case "drop": return m("360-rater-removed",
      about(e.cycleId, e.subjectId), `removed ${name(e.raterId)} as a ` +
      `rater for ${name(e.subjectId)}.`);
    case "answer": return m("360-feedback-sent",
      about(e.cycleId, e.subjectId),
      `sent feedback about ${name(e.subjectId)}.`);
    case "close": return m("360-closed", cycle(e.cycleId),
      "closed the collection of feedback.");
    case "release": return m("360-released",
      about(e.cycleId, e.subjectId),
      `released the feedback result to ${name(e.subjectId)}.`);
    case "box": return m("ninebox-placed", box(e.apprCycleId, e.personId),
      `placed ${name(e.personId)} in the nine-box${e.reason === ""
        ? "" : ", with a reason"}.`);
    case "boxsign": return m("ninebox-signed-off", box(e.apprCycleId,
      null), "signed off the nine-box.");
  }
}
