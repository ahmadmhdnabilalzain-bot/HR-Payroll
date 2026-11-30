import type { R360Event } from "./state";
import type { GridView, Level, Placement } from "./model";

/**
 * The nine-box grid, pure: performance (across, low to high) against
 * potential (up, low to high). A placement is a draft until HR or the
 * General manager signs the grid off; a change after that is marked
 * and needs a reason (the screen asks, `needsReason` is the rule).
 */
export type BoxKey = "futureLeader" | "growthTalent" | "roughDiamond" |
  "highPerformer" | "core" | "inconsistent" | "trustedExpert" |
  "effective" | "watch";

export const BOX_NAMES: Record<Level, Record<Level, BoxKey>> = {
  // BOX_NAMES[pot][perf]
  3: { 1: "roughDiamond", 2: "growthTalent", 3: "futureLeader" },
  2: { 1: "inconsistent", 2: "core", 3: "highPerformer" },
  1: { 1: "watch", 2: "effective", 3: "trustedExpert" },
};

export const boxKey = (pot: Level, perf: Level): BoxKey =>
  BOX_NAMES[pot][perf];

/** The grid for one appraisal cycle, from the log. */
export function gridOf(log: readonly R360Event[], apprCycleId: string)
  : GridView {
  let signed: GridView["signed"] = null;
  const history: Placement[] = [];
  for (const e of [...log].sort((a, b) => a.seq - b.seq)) {
    if (e.kind === "boxsign" && e.apprCycleId === apprCycleId) {
      signed = { by: e.by, on: e.on };
    } else if (e.kind === "box" && e.apprCycleId === apprCycleId) {
      history.push({ personId: e.personId, perf: e.perf, pot: e.pot,
        by: e.by, on: e.on, reason: e.reason,
        afterSignOff: signed !== null });
    }
  }
  const now = new Map<string, Placement>();
  for (const p of history) now.set(p.personId, p);
  return { cycleId: apprCycleId, placements: [...now.values()], history,
    signed };
}

/** A change after sign-off must say why. */
export const needsReason = (g: GridView): boolean => g.signed !== null;

/** People in one box, by name order of the given list. */
export function inBox(g: GridView, pot: Level, perf: Level): string[] {
  return g.placements.filter((p) => p.pot === pot && p.perf === perf)
    .map((p) => p.personId);
}

/** A rating of the appraisal as a starting level (a hint, not a rule). */
export function levelOfRating(rating: number | null): Level | null {
  if (rating === null) return null;
  return rating >= 4 ? 3 : rating === 3 ? 2 : 1;
}
