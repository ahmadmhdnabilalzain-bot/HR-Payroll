import { useMemo } from "react";
import type { DemoData } from "../demo/data/types";
import { useDemo, type DemoState } from "../demo/state";
import { useToast } from "../ui/Toast";
import type { Viewer } from "./access";
import type { CycleView360, RaterGroup } from "./model";
import { sourceFor, viewerFor } from "./source";
import type { R360Draft } from "./state";
import { cyclesOf } from "./view";
import type { Words } from "./words";

/** What a 360 screen reads: the cycles, the viewer and the data. */
export function use360(): { cycles: CycleView360[]; viewer: Viewer;
  d: DemoData; s: DemoState; name(id: string): string } {
  const { data: d, state: s } = useDemo();
  const viewer = useMemo(() => viewerFor(d, s), [d, s]);
  const cycles = useMemo(() => cyclesOf(sourceFor(d, s)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [d, s.r360Log]);
  const name = (id: string): string => d.people.person(id)?.name.en ?? id;
  return { cycles, viewer, d, s, name };
}

type NoMeta<E> = E extends unknown ? Omit<E, "by" | "on"> : never;
export type R360Move = NoMeta<R360Draft>;

/**
 * One way to change 360 feedback or the grid: the step goes into the
 * log as the signed-in person on the demo's today, and the toast says
 * so with an undo that takes the very same entry off again.
 */
export function useDo360(): (move: R360Move, said: string) => number {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  return (move, said) => {
    const seq = state.nextR360;
    dispatch({ type: "r360-log", event: { ...move,
      by: viewerFor(data, state).me, on: data.people.asOf } as R360Draft });
    toast.show(said, () => dispatch({ type: "r360-unlog", seq }));
    return seq;
  };
}

/** The word for a rater group, one person or the whole group. */
export function groupWord(w: Words, g: RaterGroup, one = false): string {
  if (one) return { manager: w.oneManager, peer: w.onePeer,
    report: w.oneReport, other: w.oneOther }[g];
  return { manager: w.groupManager, peer: w.groupPeer,
    report: w.groupReport, other: w.groupOther }[g];
}

export const reviewHref = (...rest: string[]): string =>
  `#/review360${rest.map((x) => `/${encodeURIComponent(x)}`).join("")}`;

export const nineHref = (apprCycleId: string): string =>
  reviewHref("ninebox", apprCycleId);
