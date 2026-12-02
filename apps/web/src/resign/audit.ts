import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { dayLong, rowsOf, type Row } from "./model";
import type { ResignAction } from "./state";

/** The line's words when a decline was given a reason (never the text). */
const GIVEN = " A reason was given.";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit trail line for a resignation step: who did what, to whose
 * resignation. The line names the person and the last working day, and
 * never the letter's words or the reason (the trail is read by roles
 * that do not read the letter). The subject opens the item page. An
 * undo is its own line (the trail is append only). `s` is the state
 * before the action.
 */
export function resignAudit(a: ResignAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const nm = (id: string) => d.people.person(id)?.name.en ?? id;
  const subject = (r: Pick<Row, "id" | "name" | "employeeId">):
    AuditAddition["subject"] => ({ kind: "resignation", id: r.id,
    type: "resign", label: `Resignation, ${r.name}`,
    personId: r.employeeId });
  if (a.type === "resign-new") {
    const r = { id: `res-${s.nextResign}`, name: nm(a.draft.employeeId),
      employeeId: a.draft.employeeId };
    return make("people.resignation-sent", "people", subject(r),
      `${r.name} sent a resignation. The last working day is ` +
      `${dayLong(a.draft.lastDay)}.`);
  }
  if (a.type === "resign-change") return changeAudit(a, s, d, make, who);
  const target = a.type === "resign-mark" ? a.mark.target : a.target;
  const r = rowsOf(d, s).find((x) => x.id === target);
  if (r === undefined) return null;
  if (a.type === "resign-change-undo") {
    return make("people.resignation-notice-undone", "people", subject(r),
      `${who} took back the agreed change to the notice of ${r.name}.`);
  }
  if (a.type === "resign-unmark") {
    return make("people.resignation-step-undone", "people", subject(r),
      `${who} took back the last step on the resignation of ${r.name}.`);
  }
  const step = r.chain.find((c) => c.order === a.mark.order);
  switch (a.mark.verdict) {
    case "withdrawn": return make("people.resignation-withdrawn", "people",
      subject(r), `${r.name} withdrew the resignation.`);
    case "declined": return make("people.resignation-declined", "people",
      subject(r), `${who} declined the resignation of ${r.name}.${GIVEN}`);
    case "signed": return step?.order === r.chain.length
      ? make("people.resignation-accepted", "people", subject(r),
        `${who} accepted the resignation of ${r.name}. The last ` +
        `working day is ${dayLong(r.lastDay)}.`)
      : make("people.resignation-signed-off", "people", subject(r),
        `${who} signed off the resignation of ${r.name}.`);
  }
}

/** An agreed shorter notice or a new notice start, with who agreed. */
function changeAudit(a: Extract<ResignAction, { type: "resign-change" }>,
  s: DemoState, d: DemoData, make: Make, who: string):
  AuditAddition | null {
  const r = rowsOf(d, s).find((x) => x.id === a.change.target);
  if (r === undefined) return null;
  const nm = (id: string) => d.people.person(id)?.name.en ?? id;
  const kind = a.change.kind === "shorter" ? "a shorter notice"
    : "a new day for notice to start";
  return make("people.resignation-notice-changed", "people",
    { kind: "resignation", id: r.id, type: "resign",
      label: `Resignation, ${r.name}`, personId: r.employeeId },
    `${who} recorded ${kind} for ${r.name}: notice from ` +
    `${dayLong(a.change.noticeFrom)}, last working day ` +
    `${dayLong(a.change.lastDay)}. Agreed by ${nm(a.change.agreedBy)}.`);
}
