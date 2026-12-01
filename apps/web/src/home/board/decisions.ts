import { peekTime } from "../../demo/data/time-load";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor, requestRows } from "../../demo/time-off";
import { reviewsToDo } from "../../people/appraisal/progress";
import { meOf } from "../../payrun/flow/view";
import { centreHeads, waitingFor } from "../../purchase/work";
import { claimsToDecide, crewToDecide } from "../../time/counts";

/**
 * What waits for the team manager's own decision, each item counted
 * once. This is the one source for the manager's Home (the cards, the
 * headline) and for the rail badges: Operations reads the overtime and
 * crew counts, Requests the leave count, Pay the purchasing count and Me
 * the reviews to rate now.
 *
 * Not here, because nobody waits on the manager to decide them: the
 * manager's own requests waiting on others, their own key results due a
 * check-in, their own documents, surveys and feedback to give. Attendance
 * is a look at today's register, not a decision (see nav/short.ts).
 */
export interface ManagerDecisions {
  /** Leave requests from the team, waiting for the manager's approval. */
  leave: number;
  /** Overtime claims from the team, waiting for the manager. */
  overtime: number;
  /** Crew overtime requests from the team, waiting for the manager. */
  crew: number;
  /** Purchase requisitions and orders the manager signs off (and the
   * purchasing items they match), as the Purchasing count reads them. */
  purchase: number;
  /** Team reviews the manager can rate now (the self review is in). */
  reviews: number;
}

/** Leave requests whose approver is the viewer and that wait. */
export function leaveWaitingForMe(d: DemoData, s: DemoState): number {
  const me = personFor(d, s.role);
  return requestRows(d, s).filter((r) => r.state === "waiting" &&
    r.approverId === me).length;
}

/**
 * What the viewer signs or matches in Purchasing: the requisitions,
 * orders, deliveries and bills asked of them. The Purchasing count
 * (nav/areas/purchase.ts) and the manager's card read this one function.
 */
export function purchaseWaits(d: DemoData, s: DemoState) {
  return waitingFor(s, meOf(d, s), d.payCalendar().asOf, centreHeads(d));
}

/** The Purchasing count: all the waits above, once each. */
export function purchaseToSign(d: DemoData, s: DemoState): number {
  const w = purchaseWaits(d, s);
  return w.reqs.length + w.orders.length + w.due.length + w.bills.length;
}

/**
 * The manager's decisions now. The Time data may still be loading: its
 * counts read as none then, and the Home waits for that data first.
 */
export function managerDecisions(d: DemoData, s: DemoState)
  : ManagerDecisions {
  const t = peekTime();
  return { leave: leaveWaitingForMe(d, s),
    overtime: t === null ? 0 : claimsToDecide(t, d, s).length,
    crew: t === null ? 0 : crewToDecide(t, d, s).length,
    purchase: purchaseToSign(d, s),
    reviews: reviewsToDo(d, s, "team") };
}

export const decisionTotal = (x: ManagerDecisions): number =>
  x.leave + x.overtime + x.crew + x.purchase + x.reviews;

/** The headline's words: the total, or the one item named. */
export type HeadlineKey = "home.teamNoneAny" | "home.teamTitle" |
  "home.teamTitleOne" | "home.teamOneOvertime" | "home.teamOneCrew" |
  "home.teamOnePurchase" | "home.teamOneReview";

export function managerHeadline(x: ManagerDecisions)
  : { key: HeadlineKey; count: number } {
  const total = decisionTotal(x);
  if (total === 0) return { key: "home.teamNoneAny", count: 0 };
  if (total > 1) return { key: "home.teamTitle", count: total };
  if (x.leave === 1) return { key: "home.teamTitleOne", count: 1 };
  if (x.overtime === 1) return { key: "home.teamOneOvertime", count: 1 };
  if (x.crew === 1) return { key: "home.teamOneCrew", count: 1 };
  if (x.purchase === 1) return { key: "home.teamOnePurchase", count: 1 };
  return { key: "home.teamOneReview", count: 1 };
}
