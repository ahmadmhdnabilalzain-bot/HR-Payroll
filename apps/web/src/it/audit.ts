import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { ItAction } from "../demo/it-state";
import type { DemoState } from "../demo/state";
import { STATUS_TEXT } from "./model";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit trail line for a step on an IT request: who did what, on
 * which request. A device line names the asset tag and the person, never
 * a price. An undo is its own line (the trail is append only).
 */
export function itAudit(a: ItAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const nm = (id: string): string => d.people.person(id)?.name.en ?? id;
  const subj = (askId: string): AuditAddition["subject"] => {
    const x = s.catAsks.find((y) => y.id === askId);
    return { kind: "request", id: askId, label: x === undefined
      ? "IT request" : `${x.name}, ${nm(x.employeeId)}` };
  };
  if (a.type === "it-unlog") {
    const e = s.itLog.find((x) => x.seq === a.seq);
    return e === undefined ? null : make("time.it-step-undone", "time",
      subj(e.askId), `${who} took back an IT step on a request.`);
  }
  const e = a.event;
  switch (e.kind) {
    case "status": return make("time.it-status", "time", subj(e.askId),
      `${who} set an IT request to ${STATUS_TEXT[e.status]
        .toLowerCase()}${e.status === "declined" ? ". A reason was given"
        : e.reason === null ? "" : `: ${e.reason}`}.`);
    case "tech": return make("time.it-assigned", "time", subj(e.askId),
      `${who} gave an IT request to ${d.it.team.find((t) =>
        t.id === e.techId)?.name ?? "a technician"}.`);
    case "device": return make("time.it-device", "time", subj(e.askId),
      `${e.auto ? "The system" : who} gave ${e.tag} and made the asset ` +
      "record.");
    case "note": return make("time.it-note", "time", subj(e.askId),
      `${who} added a note to an IT request.`);
    case "remind": return make("time.it-reminder", "time", subj(e.askId),
      `${who} reminded ${nm(e.toId)} about an IT request.`);
    case "escalate": return make("time.it-escalated", "time",
      subj(e.askId), `${who} escalated an IT request to ${nm(e.toId)}.`);
    case "return": return make("time.it-returned", "time",
      e.askId === "" ? { kind: "asset", id: e.tag, label: e.tag }
        : subj(e.askId), `${who} recorded ${e.tag} as returned.`);
    case "restock": return make("time.it-restocked", "time",
      { kind: "it-stock", id: e.modelId, label: d.it.modelOf(e.modelId)
        ?.name ?? e.modelId }, `${who} received ${e.qty} into IT stock.`);
  }
}
