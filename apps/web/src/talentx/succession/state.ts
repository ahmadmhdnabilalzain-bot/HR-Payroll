import { maySucc, refusal, replay, type Payload, type Stamp, type SuccEvent,
  type View } from "./model";
import { SEED, SEED_BASE } from "./seed";

/**
 * The succession slice: one append-only log, newest first. Every step
 * names who, their role and the demo's date, and has an undo (which
 * marks the step taken back and keeps it in the log). A step that is
 * not allowed (wrong seat, switch off, nothing to change) returns the
 * same state object, so no audit line is written.
 */
export interface SuccSlice {
  succEvents: SuccEvent[];
  nextSucc: number;
}

export type SuccAction =
  | { type: "succ-do"; p: Payload; stamp: Stamp }
  | { type: "succ-undo"; id: string; stamp: Stamp };

export const SUCC_INITIAL: SuccSlice = { succEvents: [], nextSucc: 1 };

interface Flags { succession: boolean; succext?: boolean }

interface Host extends SuccSlice {
  talentOn: Flags;
}

/**
 * The picture now: the seed (only while the switch is on) and the log.
 * With the extras off, the pre-branch seed and no extra fields.
 */
export function succView(s: SuccSlice & { talentOn?: Flags }): View {
  const ext = s.talentOn?.succext === true;
  const seed = s.talentOn?.succession !== true ? []
    : ext ? SEED : SEED_BASE;
  return replay(seed, s.succEvents, ext);
}

export function reduceSucc<S extends SuccSlice>(s: S, a: SuccAction): S {
  const h = s as unknown as Host;
  if (h.talentOn === undefined || !h.talentOn.succession ||
    !maySucc(a.stamp.role)) return s;
  const ext = h.talentOn.succext === true;
  if (a.type === "succ-undo") {
    const e = s.succEvents.find((x) => x.id === a.id);
    if (e === undefined || e.undone) return s;
    if (!ext && e.p.kind === "review") return s;
    return { ...s, succEvents: s.succEvents.map((x) =>
      x.id === a.id ? { ...x, undone: true } : x) };
  }
  if (refusal(succView(h), a.p, ext) !== null) return s;
  const id = `e${s.nextSucc}`;
  return { ...s, nextSucc: s.nextSucc + 1,
    succEvents: [{ id, stamp: a.stamp, p: a.p, undone: false },
      ...s.succEvents] };
}
