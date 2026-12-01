import type { DemoData } from "../demo/data/types";
import type { ClaimRow, CrewRequest, TimeData } from "../demo/data/time-types";
import { peekTime } from "../demo/data/time-load";
import type { DemoState } from "../demo/state";
import { visibleIds } from "../demo/time-off";
import type { NavCtx } from "../nav/types";
import { canDecideTime, phaseOf } from "./decisions";
import { needsLook, todayRows } from "./Today";

/**
 * Things waiting, for the panel counts (navigation map, section 2).
 * Null until the Time data chunk has arrived, so a count never lies.
 */
export const attendanceLook = (c: NavCtx): number | null => {
  const t = peekTime();
  return t === null ? null : todayRows(t,
    new Set(visibleIds(c.data, c.state))).filter(needsLook).length;
};

/**
 * The claims this viewer decides and that wait: the Overtime page's own
 * list. A person's own claim, or one whose approver is someone else, is
 * not a decision for the viewer (see canDecideTime).
 */
export function claimsToDecide(t: TimeData, d: DemoData,
  s: DemoState): ClaimRow[] {
  return t.claims.filter((x) => canDecideTime(d, s, x.employeeId) &&
    phaseOf(x, s) === "waiting");
}

/** The crew overtime requests this viewer decides and that are open. */
export function crewToDecide(t: TimeData, d: DemoData,
  s: DemoState): CrewRequest[] {
  return t.crew.filter((x) => canDecideTime(d, s, x.requestedBy) &&
    s.timeDecided[x.id] === undefined);
}

export const claimsWaiting = (c: NavCtx): number | null => {
  const t = peekTime();
  return t === null ? null : claimsToDecide(t, c.data, c.state).length;
};

export const crewWaiting = (c: NavCtx): number | null => {
  const t = peekTime();
  return t === null ? null : crewToDecide(t, c.data, c.state).length;
};

export const punchesToMatch = (c: NavCtx): number | null => {
  const t = peekTime();
  return t === null ? null : t.unmatched.filter((x) =>
    c.state.punchMatched[x.id] === undefined).length;
};

export const draftWeeks = (c: NavCtx): number | null => {
  const t = peekTime();
  if (t === null) return null;
  const d = t.rosterDays;
  return [0, 7].filter((i) => d[i]?.status === "draft" &&
    c.state.timeDecided[`roster-${d[i]?.iso ?? ""}`] === undefined).length;
};
