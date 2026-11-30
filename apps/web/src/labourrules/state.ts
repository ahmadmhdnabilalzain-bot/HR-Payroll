import { isValidIsoDate } from "@payroll/engine";
import { entryOf, type LabourRulesSlice, type LrKind } from "./model";

/**
 * The one reducer of labour rules: the log of reminders booked as
 * tasks (the task itself is made by the shared `task-assign`). HR and
 * the General manager write; a refusal returns the state as it was, so
 * no audit line is written for it. Nothing here is a filing.
 */
export type LrOp =
  | { op: "book"; kind: LrKind; ref: string; taskId: string; by: string;
    on: string }
  | { op: "unbook"; ref: string; by: string; on: string }
  /** The real entry date of a person; "" goes back to the joining
   * date as the stand-in. */
  | { op: "entry"; personId: string; date: string; by: string;
    on: string };

export type LrAction = { type: "lr" } & LrOp;

type Host = LabourRulesSlice & { role: string; readOnly: boolean };

const mayWrite = (s: Host): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

export function reduceLabourRules<S extends Host>(s: S, a: LrAction): S {
  if (!mayWrite(s)) return s;
  const l = s.labourRules;
  switch (a.op) {
    case "book": {
      if (a.ref === "" || a.taskId === "" ||
        l.log.some((e) => e.ref === a.ref)) return s;
      return { ...s, labourRules: { seq: l.seq + 1, log: [...l.log,
        { seq: l.seq, kind: a.kind, ref: a.ref, taskId: a.taskId,
          by: a.by, on: a.on }] } };
    }
    case "entry": {
      if (a.personId === "" || (a.date !== "" &&
        !isValidIsoDate(a.date))) return s;
      if ((entryOf(s, a.personId) ?? "") === a.date) return s;
      return { ...s, labourRules: { ...l, seq: l.seq + 1,
        entries: [...(l.entries ?? []), { seq: l.seq,
          personId: a.personId, date: a.date, by: a.by, on: a.on }] } };
    }
    case "unbook": {
      if (!l.log.some((e) => e.ref === a.ref)) return s;
      return { ...s, labourRules: { ...l,
        log: l.log.filter((e) => e.ref !== a.ref) } };
    }
  }
}
