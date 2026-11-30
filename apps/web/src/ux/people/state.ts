import type { SignRole } from "@payroll/demo-data";
import type { CareKind, Delegation, UxPeopleSlice } from "./model";

/**
 * The reducer for the people ideas. A refusal returns the state as it
 * was, so it writes no audit line. Only HR and the General Manager
 * (never a read-only seat, never IT) change anything here. The screens
 * check the signing rules (model.ts checkDelegation) before they send.
 */
export type UxPeopleAction =
  | { type: "ux-delegate"; stepId: string; role: SignRole; to: string;
    from: string | null; by: string; on: string }
  | { type: "ux-undelegate"; seq: number }
  | { type: "ux-empathy-set"; on: boolean; by: string }
  | { type: "ux-care-add"; personId: string; kind: CareKind; by: string;
    on: string }
  | { type: "ux-care-undo"; seq: number };

export const UXPEOPLE_ACTIONS = ["ux-delegate", "ux-undelegate",
  "ux-empathy-set", "ux-care-add", "ux-care-undo"] as const;

type Host = UxPeopleSlice & { role: string; readOnly: boolean };

const may = (s: Host): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

export function reduceUxPeople<S extends Host>(s: S, a: UxPeopleAction): S {
  if (!may(s)) return s;
  const u = s.uxPeople;
  const put = (n: Partial<typeof u>): S =>
    ({ ...s, uxPeople: { ...u, ...n } });
  switch (a.type) {
    case "ux-delegate": {
      const old = u.delegations.find((x) => x.stepId === a.stepId &&
        x.role === a.role) ?? null;
      const d: Delegation = { seq: u.seq, stepId: a.stepId, role: a.role,
        to: a.to, from: a.from, by: a.by, on: a.on, replaced: old };
      return put({ seq: u.seq + 1, delegations: [...u.delegations
        .filter((x) => x !== old), d] });
    }
    case "ux-undelegate": {
      const d = u.delegations.find((x) => x.seq === a.seq);
      if (d === undefined) return s;
      return put({ delegations: [...u.delegations.filter((x) => x !== d),
        ...(d.replaced === null ? [] : [d.replaced])] });
    }
    case "ux-empathy-set":
      return u.empathy === a.on ? s : put({ empathy: a.on });
    case "ux-care-add":
      return put({ seq: u.seq + 1, care: [...u.care, { seq: u.seq,
        personId: a.personId, kind: a.kind, on: a.on, by: a.by }] });
    case "ux-care-undo":
      return u.care.some((x) => x.seq === a.seq)
        ? put({ care: u.care.filter((x) => x.seq !== a.seq) }) : s;
  }
}
