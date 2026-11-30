import type { Comments, Level, RaterGroup, Scores } from "./model";

/**
 * 360 feedback and the nine-box during the demo: one append-only log
 * of what people did. The cycles, the raters, the answers, the
 * releases and the grid are all worked out from the seed (seed.ts)
 * and this log (view.ts), so an undo is simply taking the entry off
 * again. Its own slice; nothing here is an approval, so HR's "Waiting
 * for a decision" never moves.
 */
interface Base { seq: number; by: string; on: string }

export type R360Event = Base & (
  | { kind: "open"; cycleId: string; name: string;
    appraisalCycleId: string; minRaters: number; subjectIds: string[] }
  | { kind: "suggest"; cycleId: string; subjectId: string;
    raterId: string; group: RaterGroup }
  | { kind: "pick"; cycleId: string; subjectId: string; raterId: string;
    group: RaterGroup }
  | { kind: "confirm"; cycleId: string; subjectId: string;
    raterId: string }
  | { kind: "drop"; cycleId: string; subjectId: string; raterId: string }
  | { kind: "answer"; cycleId: string; subjectId: string; raterId: string;
    scores: Scores; comments: Comments }
  | { kind: "close"; cycleId: string }
  | { kind: "release"; cycleId: string; subjectId: string }
  | { kind: "box"; apprCycleId: string; personId: string; perf: Level;
    pot: Level; reason: string }
  | { kind: "boxsign"; apprCycleId: string });

type Drop<E> = E extends R360Event ? Omit<E, "seq"> : never;
export type R360Draft = Drop<R360Event>;

export interface R360Slice {
  r360Log: R360Event[];
  /** Counter for seq and new ids, made in the reducer (StrictMode). */
  nextR360: number;
}

export type R360Action =
  | { type: "r360-log"; event: R360Draft }
  | { type: "r360-unlog"; seq: number };

export const R360_INITIAL: R360Slice = { r360Log: [], nextR360: 1 };

export function reduceR360<S extends R360Slice>(s: S, a: R360Action): S {
  switch (a.type) {
    case "r360-log": return { ...s, nextR360: s.nextR360 + 1,
      r360Log: [...s.r360Log, { ...a.event, seq: s.nextR360 } as
        R360Event] };
    case "r360-unlog": return s.r360Log.some((e) => e.seq === a.seq)
      ? { ...s, r360Log: s.r360Log.filter((e) => e.seq !== a.seq) } : s;
  }
}

/** The id the next opened cycle gets (for a link after the save). */
export const nextCycleId = (s: R360Slice): string =>
  `r360-${String(s.nextR360)}`;
