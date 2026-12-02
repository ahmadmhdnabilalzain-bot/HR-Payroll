/**
 * Suspension as a recorded state in the employee lifecycle (PEO-025).
 * HR opens a suspension; the General manager signs off, declines, or
 * later takes it back; HR lifts it with a date and an outcome. The
 * slice is append only: nothing is deleted, every step is an event
 * with its own date and author, and nothing here reads a clock.
 *
 * The pay effect is a company policy (the client's own, versioned,
 * default "no change") and is a figure only: it is never applied to a
 * pay run (see effect.ts).
 */
import { cleanReason, isDeclineReason } from "../demo/decline-reason";

export type Category = "investigation" | "conduct" | "safety" | "other";
export const CATEGORIES: readonly Category[] = ["investigation",
  "conduct", "safety", "other"];

export type SuspStatus = "open" | "signed" | "declined" | "taken-back" |
  "lifted";

export type PayMode = "none" | "full" | "half" | "unpaid" | "hold";
export const PAY_MODES: readonly PayMode[] = ["none", "full", "half",
  "unpaid", "hold"];

export interface Policy {
  /** "none": no change to pay until the client chooses. */
  mode: PayMode;
  /** Days a month is divided into for a day's rate (a client setting). */
  divisor: number;
  version: number;
}

export interface SuspEvent {
  kind: "opened" | "signed" | "declined" | "taken-back" | "lifted" |
    "review";
  on: string;
  by: string;
}

export interface Suspension {
  id: string;
  /** "SUS-2026-0001". */
  reference: string;
  employeeId: string;
  category: Category;
  /** First day suspended. */
  start: string;
  /** The day a reminder asks HR to look again. Not an end date. */
  review: string;
  note: string;
  status: SuspStatus;
  openedOn: string;
  openedBy: string;
  signedOn: string | null;
  /** The first day not suspended, once lifted or taken back. */
  endedOn: string | null;
  /** Reason for a decline or a take-back. */
  reason: string;
  /** The outcome HR wrote when lifting. */
  outcome: string;
  events: SuspEvent[];
}

export type SuspDraft = Pick<Suspension, "employeeId" | "category" |
  "start" | "review" | "note"> & { on: string; by: string };

export interface SuspSlice {
  suspCases: Suspension[];
  suspPolicy: Policy;
  suspSeq: number;
}

export type SuspAction =
  | { type: "susp-open"; draft: SuspDraft }
  | { type: "susp-signoff"; id: string; on: string; by: string }
  | { type: "susp-decline"; id: string; reason: string; on: string;
    by: string }
  | { type: "susp-takeback"; id: string; reason: string; on: string;
    by: string }
  | { type: "susp-lift"; id: string; outcome: string; on: string;
    by: string }
  | { type: "susp-review"; id: string; review: string; on: string;
    by: string }
  | { type: "susp-policy"; mode: PayMode; divisor: number; on: string;
    by: string };

export const DEFAULT_POLICY: Policy = { mode: "none", divisor: 30,
  version: 0 };

export const SUSP_INITIAL: SuspSlice = { suspCases: [],
  suspPolicy: DEFAULT_POLICY, suspSeq: 1 };

export const referenceOf = (on: string, n: number): string =>
  `SUS-${on.slice(0, 4)}-${String(n).padStart(4, "0")}`;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const blank = (x: string): boolean => x.trim() === "";

/** Open or in force: a person has one such suspension at a time. */
export const isLive = (c: Pick<Suspension, "status">): boolean =>
  c.status === "open" || c.status === "signed";

function change(s: SuspSlice, id: string,
  fn: (c: Suspension) => Suspension | null): SuspSlice {
  const at = s.suspCases.findIndex((c) => c.id === id);
  const c = s.suspCases[at];
  if (c === undefined) return s;
  const next = fn(c);
  if (next === null) return s;
  return { ...s, suspCases: s.suspCases.map((x, i) =>
    i === at ? next : x) };
}

const add = (c: Suspension, kind: SuspEvent["kind"], on: string,
  by: string): SuspEvent[] => [...c.events, { kind, on, by }];

export function reduceSusp<S extends SuspSlice>(s: S, a: SuspAction): S {
  switch (a.type) {
    case "susp-open": {
      const d = a.draft;
      if (blank(d.employeeId) || !ISO.test(d.start) ||
        !ISO.test(d.review) || d.review < d.start ||
        d.by === d.employeeId) return s;
      if (s.suspCases.some((c) => c.employeeId === d.employeeId &&
        isLive(c))) return s;
      const c: Suspension = { id: `susp-${s.suspSeq}`,
        reference: referenceOf(d.on, s.suspSeq),
        employeeId: d.employeeId, category: d.category, start: d.start,
        review: d.review, note: d.note.trim(), status: "open",
        openedOn: d.on, openedBy: d.by, signedOn: null, endedOn: null,
        reason: "", outcome: "",
        events: [{ kind: "opened", on: d.on, by: d.by }] };
      return { ...s, suspSeq: s.suspSeq + 1,
        suspCases: [c, ...s.suspCases] };
    }
    case "susp-signoff":
      return change(s, a.id, (c) => c.status !== "open" ||
        a.by === c.employeeId ? null : { ...c, status: "signed",
        signedOn: a.on, events: add(c, "signed", a.on, a.by) }) as S;
    case "susp-decline":
      return change(s, a.id, (c) => c.status !== "open" ||
        !isDeclineReason(a.reason) || a.by === c.employeeId ? null
        : { ...c, status: "declined", reason: cleanReason(a.reason),
          events: add(c, "declined", a.on, a.by) }) as S;
    case "susp-takeback":
      return change(s, a.id, (c) => c.status !== "signed" ||
        blank(a.reason) || a.by === c.employeeId ? null
        : { ...c, status: "taken-back", reason: a.reason.trim(),
          endedOn: a.on, events: add(c, "taken-back", a.on, a.by) }) as S;
    case "susp-lift":
      return change(s, a.id, (c) => c.status !== "signed" ||
        blank(a.outcome) || !ISO.test(a.on) || a.on < c.start ? null
        : { ...c, status: "lifted", outcome: a.outcome.trim(),
          endedOn: a.on, events: add(c, "lifted", a.on, a.by) }) as S;
    case "susp-review":
      return change(s, a.id, (c) => c.status !== "signed" ||
        !ISO.test(a.review) || a.review < c.start || a.review === c.review
        ? null : { ...c, review: a.review,
          events: add(c, "review", a.on, a.by) }) as S;
    case "susp-policy": {
      const divisor = Math.floor(a.divisor);
      if (!PAY_MODES.includes(a.mode) || divisor < 20 || divisor > 31) {
        return s;
      }
      return { ...s, suspPolicy: { mode: a.mode, divisor,
        version: s.suspPolicy.version + 1 } };
    }
  }
}
