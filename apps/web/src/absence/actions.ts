import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { proofNeeded, spanDays } from "./rules";
import { noShowKey, type AbsenceKind, type RecordDraft } from "./state";

/**
 * Builders for the actions of this module: the draft of a record with
 * its day count and proof flag worked out by the rules, so the screens
 * and the tests build it the same way. Pure; nothing reads a clock.
 */
export interface RecordInput {
  employeeId: string;
  kind: AbsenceKind;
  startDate: string;
  endDate: string;
  reason: string;
  /** Set when the record settles today's no-show of that person. */
  fromNoShow: boolean;
}

/** Kinds that never wait for proof when HR records them. */
const NO_PROOF: readonly AbsenceKind[] = ["unauthorised", "unpaid",
  "annual"];

export function recordDraft(d: DemoData, s: DemoState, i: RecordInput):
  RecordDraft {
  const by = personFor(d, s.role);
  return { employeeId: i.employeeId, kind: i.kind,
    startDate: i.startDate, endDate: i.endDate,
    days: spanDays(i.kind, i.startDate, i.endDate, s),
    reason: i.reason.trim(), origin: i.fromNoShow ? "no-show" : "hr",
    noShowKey: i.fromNoShow ? noShowKey(i.employeeId, i.startDate) : null,
    // A no-show recorded as leave that carries proof always waits for
    // it; a record made in advance waits only when the rule asks.
    proofNeeded: i.fromNoShow ? !NO_PROOF.includes(i.kind)
      : proofNeeded(i.kind, i.startDate, s),
    recordedBy: by, role: s.role, recordedOn: d.people.asOf };
}

/** Who may act on absence: HR only (the General manager reads). */
export const mayRecord = (s: Pick<DemoState, "role" | "readOnly">):
  boolean => s.role === "hr" && !s.readOnly;
