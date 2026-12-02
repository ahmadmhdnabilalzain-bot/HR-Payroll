import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { clean } from "../payrun/flow/state";
import { seatOfSession } from "../payrun/flow/model";
import {
  isResidencyValue,
  NOTE_MAX,
  type Residency,
  type ResidencyKind,
  type ResidencySlice,
  type ResidencyValue,
} from "./model";

/**
 * HR and the General manager record the setting. The first time, either
 * records it. After that HR proposes and the General manager books or
 * declines; the General manager's own change is booked at once. Every
 * accepted action adds a line to the history (append-only). A refusal
 * returns the state as it was, so no audit line is written.
 */
export type ResidencyAction =
  | { type: "res-set"; value: ResidencyValue; note: string; by: string;
    on: string }
  | { type: "res-propose"; value: ResidencyValue; note: string; by: string;
    on: string }
  | { type: "res-book"; by: string; on: string }
  | { type: "res-decline"; by: string; on: string; reason: string }
  | { type: "res-withdraw"; by: string; on: string };

export const RESIDENCY_ACTIONS = ["res-set", "res-propose", "res-book",
  "res-decline", "res-withdraw"] as const;

type Host = ResidencySlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[] };

const same = (r: Residency, value: ResidencyValue, note: string): boolean =>
  r.value === value && r.note === note;

function add<S extends Host>(s: S, p: Partial<Residency>, kind:
  ResidencyKind, value: ResidencyValue, note: string, by: string,
  on: string, reason?: string): S {
  const r = s.residency;
  const line = reason === undefined ? { seq: r.seq, kind, value, note, by,
    on } : { seq: r.seq, kind, value, note, by, on, reason };
  return { ...s, residency: { ...r, ...p, history: [...r.history, line],
    seq: r.seq + 1 } };
}

export function reduceResidency<S extends Host>(s: S, a: ResidencyAction)
  : S {
  const r = s.residency;
  const seat = seatOfSession(s);
  const staff = seat === "hr" || seat === "gm";
  switch (a.type) {
    case "res-set": {
      const note = clean(a.note, NOTE_MAX);
      if (!staff || !isResidencyValue(a.value)) return s;
      if (r.pending !== null || same(r, a.value, note)) return s;
      // After the first time only the General manager books at once.
      if (r.everSet && seat !== "gm") return s;
      return add(s, { value: a.value, note, setBy: a.by, setOn: a.on,
        everSet: true }, r.everSet ? "booked" : "set", a.value, note,
      a.by, a.on);
    }
    case "res-propose": {
      const note = clean(a.note, NOTE_MAX);
      if (seat !== "hr" || !r.everSet || r.pending !== null ||
        !isResidencyValue(a.value) || same(r, a.value, note)) return s;
      return add(s, { pending: { value: a.value, note, by: a.by,
        on: a.on } }, "proposed", a.value, note, a.by, a.on);
    }
    case "res-book": {
      const p = r.pending;
      if (seat !== "gm" || p === null) return s;
      return add(s, { value: p.value, note: p.note, setBy: a.by,
        setOn: a.on, pending: null }, "booked", p.value, p.note, a.by,
      a.on);
    }
    case "res-decline": {
      const p = r.pending;
      if (seat !== "gm" || p === null || !isDeclineReason(a.reason)) return s;
      return add(s, { pending: null }, "declined", p.value, p.note, a.by,
        a.on, cleanReason(a.reason));
    }
    case "res-withdraw": {
      const p = r.pending;
      if (seat !== "hr" || p === null) return s;
      return add(s, { pending: null }, "withdrawn", p.value, p.note, a.by,
        a.on);
    }
  }
}
