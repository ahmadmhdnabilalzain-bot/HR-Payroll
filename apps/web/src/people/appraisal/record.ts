import type { ApprReminder } from "../../demo/appraisal-state";
import { APPR_PERSON_CODES } from "../../demo/appraisal-audit";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { shortDay } from "../team/common";
import type { Visibility } from "./access";
import type { ReviewView } from "./model";

/**
 * What a review record says about itself: what it is waiting for, who
 * owns that step, since when, who it goes to if the owner stays late,
 * and its history. Pure over (data, state).
 */

export interface Owner {
  /** The person who owes the step; null when nothing is owed. */
  id: string | null;
  step: string;
  since: string;
  due: string | null;
  /** Who is told when the owner stays late; null for none. */
  escalateTo: string | null;
}

export function ownerOf(d: DemoData, s: DemoState, r: ReviewView): Owner {
  const { hrId, gmId } = d.people.personas();
  const dates = r.cycle.spec.dates;
  const asOf = d.people.asOf;
  switch (r.status) {
    case "not-started":
    case "self-draft": return { id: r.employeeId, step: "Self review",
      since: dates.opens, due: dates.selfDue,
      escalateTo: r.managerId ?? hrId };
    case "self-in":
    case "manager-draft": return { id: r.managerId ?? hrId,
      step: r.managerId === null ? "Recorded by HR from the board chair"
        : "Manager review", since: r.selfSentOn ?? dates.opens,
      due: dates.managerDue, escalateTo: r.managerId === null
        ? gmId : hrId };
    case "manager-in": return { id: hrId, step: "Calibration",
      since: r.managerSentOn ?? dates.managerDue,
      due: dates.calibrationDue, escalateTo: gmId };
    case "locked": return { id: gmId, step: "Sign-off",
      since: s.apprLocked[r.cycle.spec.id] ?? asOf,
      due: dates.signoffDue, escalateTo: hrId };
    case "shared": return { id: r.ack === null ? r.employeeId : null,
      step: "Acknowledge the result", since: r.cycle.sharedOn ?? asOf,
      due: null, escalateTo: r.managerId ?? hrId };
    case "acknowledged": return r.ack?.kind === "disagree"
      ? { id: hrId, step: "Follow up on a disagreement",
        since: r.ack.on, due: null, escalateTo: gmId }
      : { id: null, step: "Done", since: r.ack?.on ?? asOf, due: null,
        escalateTo: null };
  }
}

/** The one sentence under "Next" on a record. */
export function nextText(d: DemoData, r: ReviewView, o: Owner): string {
  const who = o.id === null ? "" : d.people.person(o.id)?.name.en ?? "";
  if (o.id === null) return "Nothing more to do on this appraisal.";
  const by = o.due === null ? "" : `, due ${shortDay(o.due)}`;
  return `${o.step} is with ${who}${by}.`;
}

export interface Line { when: string; what: string; iso: string }

/** What happened so far (newest last), from the seed and the audit trail. */
export function historyOf(d: DemoData, s: DemoState, r: ReviewView,
  vis: Visibility): Line[] {
  const dates = r.cycle.spec.dates;
  const out: Line[] = [{ iso: dates.opens, when: "",
    what: `${r.cycle.spec.name} opened.` }];
  if (r.selfSentOn !== null && s.apprSelf[r.id] === undefined) {
    out.push({ iso: r.selfSentOn, when: "", what: "Self review sent." });
  }
  if (vis.internal && r.managerSentOn !== null &&
    s.apprMgr[r.id] === undefined) {
    out.push({ iso: r.managerSentOn, when: "",
      what: "Manager review sent to calibration." });
  }
  if (r.final !== null) {
    out.push({ iso: r.final.sharedOn, when: "",
      what: "Result shared." });
  }
  for (const e of s.auditAdded) {
    const mine = e.subject.kind === "appraisal" && e.subject.id === r.id;
    const cycle = e.subject.kind === "appraisal-cycle" &&
      e.subject.id === r.cycle.spec.id;
    if (!mine && !cycle) continue;
    if (!vis.internal && !APPR_PERSON_CODES.includes(e.action)) continue;
    out.push({ iso: e.on, when: "", what: e.summary });
  }
  return out.sort((a, b) => a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : 0)
    .map((x) => ({ ...x, when: shortDay(x.iso) }));
}

let counter = 0;
/** A fresh id for a reminder or a note made in the demo. */
export const freshId = (prefix: string, taken: readonly { id: string }[])
  : string => `${prefix}-${String(taken.length + 1)}-${String(++counter)}`;

export function reminderFor(s: DemoState, cycleId: string,
  reviewId: string | null, toId: string, byId: string, on: string,
  kind: ApprReminder["kind"] = "manual"): ApprReminder {
  return { id: freshId("ar", s.apprReminders), cycleId, reviewId, kind,
    toId, byId, on };
}
