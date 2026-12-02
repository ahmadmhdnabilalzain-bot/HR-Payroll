import type {
  Edit,
  LoanSeed,
  PatternAssignment,
  Ramadan,
  RoleKey,
  ShiftSettings,
} from "./data/shifts-types";
import { cleanReason, isDeclineReason } from "./decline-reason";
import type { Role } from "./state";

/**
 * Shifts and branch pay, done during the demo (spec: docs/specs/
 * 2026-11-29-shifts-branches.md). One slice. Every change is a list
 * of small ops, so one reducer serves all of them and every action
 * has an exact undo (`invertOps`, worked out from the state before).
 * Nothing here is a decision in the approvals inbox, so it never
 * feeds "Waiting for a decision".
 */
export interface Who { by: string; role: Role; on: string }

export interface Published extends Who {
  /** What each person was on, per day of the week, when published. */
  snapshot: Record<string, (string | null)[]>;
}

/** A roster change, tracked once the week is published. */
export interface ShiftChange {
  id: string;
  branchId: string;
  employeeId: string;
  date: string;
  from: string | null;
  to: string | null;
  by: string;
  on: string;
  /** The week was published when the change was made. */
  afterPublish: boolean;
  /** Staff were told (a republish). */
  told: boolean;
}

export interface OpenMade {
  id: string;
  branchId: string;
  date: string;
  shiftId: string;
  role: RoleKey;
  reason: string;
  /** The gap it came from, when it did. */
  gapId: string | null;
  by: string;
  on: string;
}

export interface Claim {
  id: string;
  openId: string;
  employeeId: string;
  kind: "claim" | "bid";
  note: string;
  on: string;
}

export interface OpenVerdict extends Who {
  employeeId: string | null;
  verdict: "sign-off" | "decline";
  /** Why, in the decider's words (needed to decline; "" to sign off). */
  reason: string;
}

export interface SwapReq {
  id: string;
  fromId: string;
  toId: string;
  date: string;
  reason: string;
  on: string;
}

export interface SwapVerdict extends Who {
  verdict: "sign-off" | "decline";
  /** Why, in the decider's words (needed to decline; "" to sign off). */
  reason: string;
}

/** A rotation template the demo made or cloned: a named cycle. */
export interface RotTpl {
  id: string;
  name: string;
  note: string;
  /** One entry per day of the cycle: a shift id, or null for off. */
  days: (string | null)[];
  /** The template it was cloned from, when it was. */
  clonedFrom: string | null;
  by: string;
  on: string;
}

/** A rotation put on a team's roster as a draft (kept for the trail). */
export interface RotRun {
  id: string;
  templateId: string;
  branchId: string;
  from: string;
  weeks: number;
  people: string[];
  /** Roster days written. */
  days: number;
  by: string;
  on: string;
}

/** A request to change one shift on one date to another shift. */
export interface ChangeReq {
  id: string;
  employeeId: string;
  date: string;
  /** The shift on the roster when it was asked. */
  fromShiftId: string;
  toShiftId: string;
  reason: string;
  /** Who asked: the person, or a manager for them. */
  by: string;
  on: string;
}

export interface ChangeVerdict extends Who {
  verdict: "sign-off" | "decline";
  /** Why, in the decider's words (needed to decline). */
  reason: string;
}

export interface LoanRec extends LoanSeed { by: string; on: string }

export interface ShiftNote {
  id: string;
  employeeId: string;
  title: string;
  body: string;
  on: string;
  /** Where it opens. */
  href: string;
}

export interface Consolidation extends Who {
  /** Branch id to why it went ahead unsigned. */
  reasons: Record<string, string>;
}

export interface ShiftsState {
  edits: Record<string, Edit>;
  awayAdd: Record<string, string>;
  awayDrop: string[];
  assignAdd: PatternAssignment[];
  assignDrop: string[];
  ramadan: Ramadan | null;
  settings: ShiftSettings | null;
  published: Record<string, Published>;
  log: ShiftChange[];
  opens: OpenMade[];
  openGone: string[];
  claims: Claim[];
  claimGone: string[];
  openDecided: Record<string, OpenVerdict>;
  swaps: SwapReq[];
  swapGone: string[];
  swapDecided: Record<string, SwapVerdict>;
  loans: LoanRec[];
  loanGone: string[];
  /** Branch id to the branch manager's pay sign off. */
  paySigned: Record<string, Who>;
  consolidated: Consolidation | null;
  notes: ShiftNote[];
  nextN: number;
  /** Rotation templates and change requests are absent until used, so
   * the start state (and its fixture hash) is unchanged. */
  tpls?: RotTpl[];
  rotRuns?: RotRun[];
  changeReqs?: ChangeReq[];
  changeDecided?: Record<string, ChangeVerdict>;
}

export interface ShiftsSlice { shifts: ShiftsState }

/** Khalidiya's October pay was signed off before the demo's today. */
export const SHIFTS_INITIAL: ShiftsSlice = { shifts: {
  edits: {}, awayAdd: {}, awayDrop: [], assignAdd: [], assignDrop: [],
  ramadan: null, settings: null, published: {}, log: [], opens: [],
  openGone: [], claims: [], claimGone: [], openDecided: {}, swaps: [],
  swapGone: [], swapDecided: {}, loans: [], loanGone: [],
  paySigned: { kha: { by: "emp-003", role: "manager",
    on: "2026-10-26" } },
  consolidated: null, notes: [], nextN: 1 } };

/** The record maps and lists an op may change. */
export type MapField = "edits" | "awayAdd" | "published" | "openDecided" |
  "swapDecided" | "paySigned" | "changeDecided";
export type ListField = "assignAdd" | "log" | "opens" | "claims" |
  "swaps" | "loans" | "notes" | "tpls" | "rotRuns" | "changeReqs";
export type StringList = "awayDrop" | "assignDrop" | "openGone" |
  "claimGone" | "swapGone" | "loanGone";
export type ScalarField = "ramadan" | "settings" | "consolidated" |
  "nextN";

export type Op =
  | { k: "put"; f: MapField; key: string; v: unknown }
  | { k: "del"; f: MapField; key: string }
  | { k: "push"; f: ListField; v: { id: string } }
  | { k: "pull"; f: ListField; id: string }
  | { k: "mark"; f: StringList; v: string }
  | { k: "unmark"; f: StringList; v: string }
  | { k: "set"; f: ScalarField; v: unknown };

/** An item to push on a list (it keeps all its fields). */
export const item = <T extends { id: string }>(v: T): { id: string } => v;

export interface ShiftsAudit {
  action: string;
  summary: string;
  subject: { kind: string; id: string; label: string; type?: string };
}

export type ShiftsAction =
  | { type: "sh-do"; ops: Op[]; audit: ShiftsAudit };

type Bag = Record<string, unknown>;
const bag = (s: ShiftsState): Bag => s as unknown as Bag;

/** The optional fields read as empty until first used. */
const MAPS: string[] = ["changeDecided"];
const LISTS: string[] = ["tpls", "rotRuns", "changeReqs"];
const orEmpty = (cur: unknown, f: string): unknown => cur ??
  (MAPS.includes(f) ? {} : LISTS.includes(f) ? [] : undefined);

function applyOne(s: ShiftsState, o: Op): ShiftsState {
  const cur = orEmpty(bag(s)[o.f], o.f);
  switch (o.k) {
    case "put": return { ...s, [o.f]: { ...(cur as Bag), [o.key]: o.v } };
    case "del": {
      const { [o.key]: _gone, ...rest } = cur as Bag;
      return { ...s, [o.f]: rest };
    }
    case "push": return { ...s, [o.f]: [o.v, ...(cur as unknown[])] };
    case "pull": return { ...s, [o.f]: (cur as { id: string }[])
      .filter((x) => x.id !== o.id) };
    case "mark": return (cur as string[]).includes(o.v) ? s
      : { ...s, [o.f]: [...(cur as string[]), o.v] };
    case "unmark": return { ...s, [o.f]: (cur as string[])
      .filter((x) => x !== o.v) };
    case "set": return { ...s, [o.f]: o.v };
  }
}

export const applyOps = (s: ShiftsState, ops: readonly Op[]): ShiftsState =>
  ops.reduce(applyOne, s);

/** The ops that put the state back as it was before `ops`. */
export function invertOps(s: ShiftsState, ops: readonly Op[]): Op[] {
  const out: Op[] = [];
  let at = s;
  for (const o of ops) {
    const cur = orEmpty(bag(at)[o.f], o.f);
    switch (o.k) {
      case "put":
      case "del": {
        const had = (cur as Bag)[o.key];
        const exists = o.key in (cur as Bag);
        out.unshift(exists ? { k: "put", f: o.f, key: o.key, v: had }
          : { k: "del", f: o.f, key: o.key });
        break;
      }
      case "push": out.unshift({ k: "pull", f: o.f, id: o.v.id }); break;
      case "pull": {
        const item = (cur as { id: string }[]).find((x) => x.id === o.id);
        if (item !== undefined) out.unshift({ k: "push", f: o.f, v: item });
        break;
      }
      case "mark": if (!(cur as string[]).includes(o.v)) {
        out.unshift({ k: "unmark", f: o.f, v: o.v });
      } break;
      case "unmark": if ((cur as string[]).includes(o.v)) {
        out.unshift({ k: "mark", f: o.f, v: o.v });
      } break;
      case "set": out.unshift({ k: "set", f: o.f, v: cur }); break;
    }
    at = applyOne(at, o);
  }
  return out;
}

interface WithShifts extends ShiftsSlice { }

/** The records a decline is kept in (each has a verdict and a reason). */
const DECLINE_MAPS: readonly string[] = ["changeDecided", "openDecided",
  "swapDecided"];

/** A decline put with no valid reason refuses the whole action. */
function isDeclineWithoutReason(o: Op): boolean {
  if (o.k !== "put" || !DECLINE_MAPS.includes(o.f)) return false;
  const v = o.v as { verdict?: unknown; reason?: unknown } | null;
  return v?.verdict === "decline" && !isDeclineReason(v.reason);
}

/** A decline put with its reason as it is stored (ends trimmed). */
function cleanDecline(o: Op): Op {
  if (o.k !== "put" || !DECLINE_MAPS.includes(o.f)) return o;
  const v = o.v as { verdict?: unknown; reason?: string } | null;
  if (v?.verdict !== "decline" || typeof v.reason !== "string") return o;
  return { ...o, v: { ...v, reason: cleanReason(v.reason) } };
}

/** The one rule for every decline: no valid reason, no decline. */
export function reduceShifts<S extends WithShifts>(s: S, a: ShiftsAction):
  S {
  if (a.ops.some(isDeclineWithoutReason)) return s;
  return { ...s, shifts: applyOps(s.shifts, a.ops.map(cleanDecline)) };
}

/** The key a published week is stored under. */
export const pubKey = (branchId: string, monday: string): string =>
  `${branchId}|${monday}`;
