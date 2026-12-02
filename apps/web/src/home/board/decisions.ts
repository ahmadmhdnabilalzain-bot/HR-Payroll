import { peekTime } from "../../demo/data/time-load";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor, requestRows } from "../../demo/time-off";
import type { Lang } from "../../i18n/types";
import { registry } from "../../kernel/registry";
import { reviewsToDo } from "../../people/appraisal/progress";
import { enabled } from "../../tenant/modules";
import { claimsToDecide, crewToDecide } from "../../time/counts";
import type { Tile } from "./tiles";

/**
 * What waits for the team manager's own decision, each item counted
 * once. This is the one source for the manager's Home (the cards, the
 * headline) and for the rail badges: Operations reads the overtime and
 * crew counts, Requests the leave count, Me the reviews to rate now, and
 * each optional module's own decisions (Purchasing's sign-offs) read the
 * same provider that builds its Home card (a tile with `decision: true`).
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
  /** Team reviews the manager can rate now (the self review is in). */
  reviews: number;
  /** Decisions the optional modules add (decision tiles, see above). */
  modules: number;
}

/** Leave requests whose approver is the viewer and that wait. */
export function leaveWaitingForMe(d: DemoData, s: DemoState): number {
  const me = personFor(d, s.role);
  return requestRows(d, s).filter((r) => r.state === "waiting" &&
    r.approverId === me).length;
}

/**
 * The Home tiles the modules add that are decisions for this board,
 * while the module is on. The Home cards and the total both read this.
 */
export function moduleDecisionTiles(d: DemoData, s: DemoState,
  board: "manager", lang?: Lang): Tile[] {
  return registry().tiles(enabled).filter((t) => t.decision === true &&
    t.boards.includes(board) && (t.when === undefined || t.when(d, s)))
    .map((t) => t.provide(d, s, lang));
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
    reviews: reviewsToDo(d, s, "team"),
    modules: moduleDecisionTiles(d, s, "manager").reduce((sum, x) =>
      sum + x.count, 0) };
}

export const decisionTotal = (x: ManagerDecisions): number =>
  x.leave + x.overtime + x.crew + x.reviews + x.modules;

/** The headline's words: the total, or the one item named. */
export type HeadlineKey = "home.teamNoneAny" | "home.teamTitle" |
  "home.teamTitleOne" | "home.teamOneOvertime" | "home.teamOneCrew" |
  "home.teamOneThing" | "home.teamOneReview";

export function managerHeadline(x: ManagerDecisions)
  : { key: HeadlineKey; count: number } {
  const total = decisionTotal(x);
  if (total === 0) return { key: "home.teamNoneAny", count: 0 };
  if (total > 1) return { key: "home.teamTitle", count: total };
  if (x.leave === 1) return { key: "home.teamTitleOne", count: 1 };
  if (x.overtime === 1) return { key: "home.teamOneOvertime", count: 1 };
  if (x.crew === 1) return { key: "home.teamOneCrew", count: 1 };
  if (x.modules === 1) return { key: "home.teamOneThing", count: 1 };
  return { key: "home.teamOneReview", count: 1 };
}
