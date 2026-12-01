import { replay, refusal, undoRefusal, type DevEvent, type Payload,
  type Stamp, type View, type Who } from "./model";
import { SEED } from "./seed";

/**
 * The development plan slice: one append-only log, newest first. Every
 * step names who, their role and the demo's date, and has an undo (which
 * marks the step taken back and keeps it in the log). A step that is not
 * allowed returns the same state object, so no audit line is written.
 */
export interface DevSlice {
  devEvents: DevEvent[];
  nextDev: number;
}

export type DevAction =
  | { type: "devp-do"; p: Payload; stamp: Stamp; approverId: string | null }
  | { type: "devp-undo"; id: string; stamp: Stamp;
    approverId: string | null };

export const DEV_INITIAL: DevSlice = { devEvents: [], nextDev: 1 };

interface Host extends DevSlice {
  talentOn: { devplan: boolean };
}

/** The picture now: the seed (only while the switch is on) and the log. */
export function devView(s: DevSlice & { talentOn?: { devplan: boolean } })
  : View {
  return replay(s.talentOn?.devplan === true ? SEED : [], s.devEvents);
}

const whoOf = (a: { stamp: Stamp; approverId: string | null }): Who => ({
  me: a.stamp.by, role: a.stamp.role, approverId: a.approverId });

export function reduceDev<S extends DevSlice>(s: S, a: DevAction): S {
  const h = s as unknown as Host;
  if (h.talentOn === undefined || !h.talentOn.devplan) return s;
  const w = whoOf(a);
  if (a.type === "devp-undo") {
    if (undoRefusal(devView(h), s.devEvents, a.id, w) !== null) return s;
    return { ...s, devEvents: s.devEvents.map((x) =>
      x.id === a.id ? { ...x, undone: true } : x) };
  }
  if (refusal(devView(h), a.p, w) !== null) return s;
  const id = `d${s.nextDev}`;
  return { ...s, nextDev: s.nextDev + 1,
    devEvents: [{ id, stamp: a.stamp, p: a.p, undone: false },
      ...s.devEvents] };
}
