import type { LabourRulesSlice, LrKind } from "./model";

/**
 * The one reducer of labour rules: the log of reminders booked as
 * tasks (the task itself is made by the shared `task-assign`). HR and
 * the General manager write; a refusal returns the state as it was, so
 * no audit line is written for it. Nothing here is a filing.
 */
export type LrOp =
  | { op: "book"; kind: LrKind; ref: string; taskId: string; by: string;
    on: string }
  | { op: "unbook"; ref: string; by: string; on: string };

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
    case "unbook": {
      if (!l.log.some((e) => e.ref === a.ref)) return s;
      return { ...s, labourRules: { ...l,
        log: l.log.filter((e) => e.ref !== a.ref) } };
    }
  }
}
