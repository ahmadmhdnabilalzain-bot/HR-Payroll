import { clean } from "../payrun/flow/state";
import {
  MAX_NOTE,
  isHours,
  whyNotHours,
  whyNotProbation,
  type Period,
  type PartTimeSlice,
  type PartTimeState,
} from "./model";

/**
 * The reducer for part-time hours and the probation log. HR and the
 * General manager write; a refusal returns the state as it was, so no
 * audit line is written for it. `prior` is the person's same-employer
 * probations as the screen read them from the workforce record plus
 * this log: the reducer checks it again against the log it holds.
 */
export type PartTimeOp =
  | { op: "week"; hours: number | null; by: string; on: string }
  | { op: "hours"; empId: string; hours: number | null; by: string;
    on: string }
  | { op: "prob-add"; empId: string; start: string; months: number;
    otherEntity: boolean; note: string; workforce: Period | null;
    asOf: string; by: string; on: string }
  | { op: "prob-void"; id: string; reason: string; by: string;
    on: string };

export type PartTimeAction = { type: "pt" } & PartTimeOp;

type Host = PartTimeSlice & { role: string; readOnly: boolean };

const mayWrite = (s: Host): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

function put<S extends Host>(s: S, p: Partial<PartTimeState>,
  what: string, by: string, on: string): S {
  const h = s.partTime;
  return { ...s, partTime: { ...h, ...p, log: [...h.log, { seq: h.seq,
    what, by, on }], seq: h.seq + 1 } };
}

export function reducePartTime<S extends Host>(s: S, a: PartTimeAction):
  S {
  if (!mayWrite(s)) return s;
  const h = s.partTime;
  switch (a.op) {
    case "week": {
      if (a.hours !== null && !isHours(a.hours)) return s;
      if (a.hours === h.fullTimeHours) return s;
      return put(s, { fullTimeHours: a.hours }, "week", a.by, a.on);
    }
    case "hours": {
      if (a.empId === "") return s;
      if (a.hours === null) {
        if (h.hours[a.empId] === undefined) return s;
        const next = { ...h.hours };
        delete next[a.empId];
        return put(s, { hours: next }, "hours-clear", a.by, a.on);
      }
      if (whyNotHours(a.hours, h.fullTimeHours) !== null) return s;
      if (h.hours[a.empId] === a.hours) return s;
      return put(s, { hours: { ...h.hours, [a.empId]: a.hours } },
        "hours", a.by, a.on);
    }
    case "prob-add": {
      const note = clean(a.note, MAX_NOTE);
      const logged = h.probations.filter((r) => r.empId === a.empId &&
        !r.otherEntity && r.voided === null).map((r): Period => ({
        startDate: r.start, months: r.months, passed: false,
        end: r.start, from: r.id }));
      const prior = [...(a.workforce === null ? [] : [a.workforce]),
        ...logged];
      if (whyNotProbation({ empId: a.empId, start: a.start,
        months: a.months, otherEntity: a.otherEntity, note }, prior)
        !== null) return s;
      return put(s, { probations: [...h.probations, {
        id: `pt-${h.seq}`, empId: a.empId, start: a.start,
        months: a.months, otherEntity: a.otherEntity, note, by: a.by,
        on: a.on, voided: null }] }, a.otherEntity ? "prob-other"
        : "prob-add", a.by, a.on);
    }
    case "prob-void": {
      const reason = clean(a.reason, MAX_NOTE);
      const r = h.probations.find((x) => x.id === a.id);
      if (r === undefined || r.voided !== null || reason === "") return s;
      return put(s, { probations: h.probations.map((x) => x.id === a.id
        ? { ...x, voided: { by: a.by, on: a.on, reason } } : x) },
      "prob-void", a.by, a.on);
    }
  }
}
