import type {
  OkrConfidence,
  OkrLevel,
  OkrSource,
  OkrTheme,
  OkrUnit,
} from "./data/okr-types";

/**
 * OKRs during the demo. One append-only log of what people did: a
 * check-in, a new objective or key result, a weight, an alignment, a
 * nudge, a carry-over, a saved review, a closed cycle. Everything else
 * (current values, status, progress, history, the cycles' state) is
 * worked out from the seed and this log (src/okr/model.ts), so an undo
 * is simply taking the entry off again. Its own slice: nothing here is
 * an approval, so HR's "Waiting for a decision" never moves.
 */

export interface KrDraft {
  title: string;
  unit: OkrUnit;
  direction: "up" | "down";
  start: number;
  target: number;
  weight: number;
  ownerId: string;
  source: OkrSource | null;
  /** Where a drafted key result came from (shown, never hidden). */
  basis: string;
}

export interface ObjectiveDraft {
  cycleId: string;
  level: OkrLevel;
  title: string;
  why: string;
  ownerId: string;
  departmentId: string;
  parentId: string | null;
  contributors: string[];
  theme: OkrTheme;
  krs: KrDraft[];
}

interface Base {
  seq: number;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export type OkrEvent = Base & (
  | { kind: "checkin"; krId: string; value: number | null;
    confidence: OkrConfidence; comment: string }
  | { kind: "objective"; draft: ObjectiveDraft; auto: boolean }
  | { kind: "kr"; objectiveId: string; draft: KrDraft }
  | { kind: "weight"; krId: string; weight: number }
  | { kind: "align"; objectiveId: string; parentId: string | null }
  | { kind: "nudge"; krId: string; toId: string }
  | { kind: "carry"; krId: string; toCycleId: string }
  | { kind: "review"; cycleId: string; summary: string;
    decisions: string[] }
  | { kind: "close"; cycleId: string });

type Drop<E> = E extends OkrEvent ? Omit<E, "seq"> : never;
export type OkrDraftEvent = Drop<OkrEvent>;

export interface OkrSlice {
  okrLog: OkrEvent[];
  /** Counter for seq and new ids: made in the reducer (StrictMode). */
  nextOkr: number;
}

export type OkrAction =
  | { type: "okr-log"; event: OkrDraftEvent }
  | { type: "okr-unlog"; seq: number };

export const OKR_INITIAL: OkrSlice = { okrLog: [], nextOkr: 1 };

/** The id the next new objective gets (for a link after the save). */
export const nextObjectiveId = (s: OkrSlice): string =>
  `ob-new-${String(s.nextOkr)}`;

/** The id of the nth key result made with an objective. */
export const newKrId = (seq: number, i: number | null): string =>
  i === null ? `kr-new-${String(seq)}` : `kr-new-${String(seq)}-${i + 1}`;

export function reduceOkr<S extends OkrSlice>(s: S, a: OkrAction): S {
  switch (a.type) {
    case "okr-log":
      return { ...s, okrLog: [...s.okrLog, { ...a.event,
        seq: s.nextOkr } as OkrEvent], nextOkr: s.nextOkr + 1 };
    case "okr-unlog":
      return s.okrLog.some((e) => e.seq === a.seq)
        ? { ...s, okrLog: s.okrLog.filter((e) => e.seq !== a.seq) } : s;
  }
}
