import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { OkrAction, OkrDraftEvent } from "../demo/okr-state";
import type { DemoState } from "../demo/state";
import { okrView } from "./store";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit trail line for an OKR step: who did what, to which key
 * result or objective. The trail is read by roles that may not see a
 * personal objective (IT reads it), so a personal key result is named
 * "a personal key result" and no value or comment is ever copied in.
 * An undo is its own line (the trail is append only).
 */
export function okrAudit(a: OkrAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const view = okrView(d, s);
  const nm = (id: string): string => d.people.person(id)?.name.en ?? id;
  const kr = (id: string): AuditAddition["subject"] => {
    const k = view.kr(id);
    return { kind: "key-result", id, type: "okr", label: k === undefined
      || k.level === "personal" ? "A personal key result" : k.title };
  };
  const ob = (id: string, level: string, title: string)
    : AuditAddition["subject"] => ({ kind: "objective", id,
    label: level === "personal" ? "A personal objective" : title });
  if (a.type === "okr-unlog") {
    const e = s.okrLog.find((x) => x.seq === a.seq);
    return e === undefined ? null : make("people.okr-step-undone", "people",
      e.kind === "checkin" || e.kind === "nudge" || e.kind === "weight"
        || e.kind === "carry" ? kr(e.krId)
        : { kind: "okr", id: String(e.seq), label: "Objectives" },
      `${who} took back an OKR step.`);
  }
  const e: OkrDraftEvent = a.event;
  switch (e.kind) {
    case "checkin": return make("people.okr-checkin", "people", kr(e.krId),
      `${who} checked in on a key result.`);
    case "objective": return make("people.okr-objective-added", "people",
      ob(`ob-new-${String(s.nextOkr)}`, e.draft.level, e.draft.title),
      `${who} added ${e.draft.level === "personal" ? "a personal" : `a ${
        e.draft.level}`} objective with ${e.draft.krs.length} key ` +
        `results${e.auto ? ", drafted from the role profile" : ""}.`);
    case "kr": return make("people.okr-kr-added", "people", ob(
      e.objectiveId, view.obj(e.objectiveId)?.level ?? "company",
      view.obj(e.objectiveId)?.title ?? "Objective"),
    `${who} added a key result to an objective.`);
    case "weight": return make("people.okr-weight-changed", "people",
      kr(e.krId), `${who} changed the weight of a key result.`);
    case "align": return make("people.okr-aligned", "people", ob(
      e.objectiveId, view.obj(e.objectiveId)?.level ?? "company",
      view.obj(e.objectiveId)?.title ?? "Objective"),
    e.parentId === null ? `${who} took an objective out of the line-up.`
      : `${who} lined an objective up under another.`);
    case "nudge": return make("people.okr-nudged", "people", kr(e.krId),
      `${who} asked ${nm(e.toId)} for a check-in.`);
    case "carry": return make("people.okr-carried", "people", kr(e.krId),
      `${who} carried a key result over to the next cycle.`);
    case "review": return make("people.okr-review-saved", "people",
      { kind: "cycle", id: e.cycleId, label: view.cycle(e.cycleId)?.label
        ?? "Cycle" }, `${who} saved the review of ${view.cycle(e.cycleId)
        ?.label ?? "a cycle"}.`);
    case "close": return make("people.okr-cycle-closed", "people",
      { kind: "cycle", id: e.cycleId, label: view.cycle(e.cycleId)?.label
        ?? "Cycle" }, `${who} signed off and closed ${view.cycle(
        e.cycleId)?.label ?? "a cycle"}.`);
  }
}
