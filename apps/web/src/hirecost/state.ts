import { clean } from "../payrun/flow/state";
import {
  DECISIONS,
  MAX_NOTE,
  interviewFils,
  isMonths,
  whyNotCost,
  type CostKind,
  type CostRec,
  type Decision,
  type HireCostSlice,
  type HireCostState,
} from "./model";

/**
 * The reducer for cost of hire, the Emiratisation plan and the
 * retention setting. HR and the General manager write; a refusal
 * returns the state as it was, so no audit line is written for it.
 * Nothing is deleted: a cost is voided with a reason and a retention
 * action records a decision (or an erasure request for the owner
 * process), never a removal.
 */
export type HireCostOp =
  | { op: "cost-add"; reqKey: string; hire: string; kind: CostKind;
    fils: number; minutes: number; note: string; cdate: string;
    by: string; on: string }
  | { op: "cost-void"; id: string; reason: string; by: string;
    on: string }
  | { op: "hourly"; fils: number | null; by: string; on: string }
  | { op: "emir-plan"; reqKey: string; planned: boolean; reason: string;
    by: string; on: string }
  | { op: "retention"; months: number | null; by: string; on: string }
  | { op: "export"; sample: boolean; by: string; on: string }
  | { op: "review"; candId: string; decision: Decision; reason: string;
    dueOn: string; by: string; on: string };

export type HireCostAction = { type: "hc" } & HireCostOp;

type Host = HireCostSlice & { role: string; readOnly: boolean };

const mayWrite = (s: Host): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

function put<S extends Host>(s: S, p: Partial<HireCostState>,
  what: string, by: string, on: string): S {
  const h = s.hireCost;
  return { ...s, hireCost: { ...h, ...p, log: [...h.log, { seq: h.seq,
    what, by, on }], seq: h.seq + 1 } };
}

export function reduceHireCost<S extends Host>(s: S, a: HireCostAction):
  S {
  if (!mayWrite(s)) return s;
  const h = s.hireCost;
  switch (a.op) {
    case "cost-add": {
      const minutes = a.kind === "interview" ? a.minutes : 0;
      if (whyNotCost({ reqKey: a.reqKey, kind: a.kind, fils: a.fils,
        minutes, on: a.cdate }, h.hourlyFils) !== null) return s;
      const rate = a.kind === "interview" ? h.hourlyFils ?? 0 : 0;
      const fils = a.kind === "interview" ? interviewFils(minutes, rate)
        : a.fils;
      if (fils <= 0) return s;
      const rec: CostRec = { id: `hc-${h.seq}`, reqKey: a.reqKey,
        hire: a.hire, kind: a.kind, fils, minutes, rateFils: rate,
        note: clean(a.note, MAX_NOTE), on: a.cdate, by: a.by,
        voided: null };
      return put(s, { records: [...h.records, rec] }, "cost-add", a.by,
        a.on);
    }
    case "cost-void": {
      const reason = clean(a.reason, MAX_NOTE);
      const r = h.records.find((x) => x.id === a.id);
      if (r === undefined || r.voided !== null || reason === "") return s;
      return put(s, { records: h.records.map((x) => x.id === a.id
        ? { ...x, voided: { by: a.by, on: a.on, reason } } : x) },
      "cost-void", a.by, a.on);
    }
    case "hourly": {
      if (a.fils !== null && (!Number.isSafeInteger(a.fils) ||
        a.fils <= 0 || a.fils > 100_000_000)) return s;
      if (a.fils === h.hourlyFils) return s;
      return put(s, { hourlyFils: a.fils }, "hourly", a.by, a.on);
    }
    case "emir-plan": {
      const reason = clean(a.reason, MAX_NOTE);
      const was = h.plans[a.reqKey]?.planned ?? false;
      if (a.reqKey === "" || (a.planned && reason === "") ||
        (was === a.planned && h.plans[a.reqKey]?.reason === reason)) {
        return s;
      }
      return put(s, { plans: { ...h.plans, [a.reqKey]: { planned:
        a.planned, reason, by: a.by, on: a.on } } }, "emir-plan", a.by,
      a.on);
    }
    case "retention": {
      if (a.months !== null && !isMonths(a.months)) return s;
      if (a.months === h.retentionMonths) return s;
      return put(s, { retentionMonths: a.months }, "retention", a.by,
        a.on);
    }
    case "export":
      return put(s, {}, "export", a.by, a.on);
    case "review": {
      const reason = clean(a.reason, MAX_NOTE);
      if (a.candId === "" || !DECISIONS.includes(a.decision) ||
        (a.decision === "keep" && reason === "")) return s;
      return put(s, { reviews: { ...h.reviews, [a.candId]: {
        decision: a.decision, reason, dueOn: a.dueOn, by: a.by,
        on: a.on } } }, `review-${a.decision}`, a.by, a.on);
    }
  }
}
