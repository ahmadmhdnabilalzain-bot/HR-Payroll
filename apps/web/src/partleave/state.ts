import {
  partleaveCheck,
  partleaveMinutes,
  partleaveWindow,
  type PartleaveKind,
} from "@payroll/engine";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { Role } from "../demo/state";

/**
 * Part-day leave (LEA-020): the slice. A person asks for part of one
 * day (the first half, the second half, or from/to times); the manager
 * signs it off, HR books it, either may decline. Nothing here reads a
 * clock or a random source: every action carries its own date and
 * author. Settings are versioned, newest last. On in the sample company
 * (LEDGER 24dm); HR may switch it off, and then no request can be
 * raised. It adds no figure to the default pay run or ledger.
 */
export type PartStatus = "raised" | "signed-off" | "booked" | "declined"
  | "withdrawn";
export type PartLeaveType = "annual" | "unpaid";

export interface PartStamp { by: string; on: string }

export interface PartRequest {
  id: string;
  employeeId: string;
  date: string;
  kind: PartleaveKind;
  /** Minutes after midnight ("hours" only), else null. */
  from: number | null;
  to: number | null;
  leaveType: PartLeaveType;
  reason: string;
  /** Minutes taken off, and the standard day they were counted on. */
  minutes: number;
  standard: number;
  status: PartStatus;
  raised: PartStamp;
  signedOff: PartStamp | null;
  booked: PartStamp | null;
  /** The reason a decline was given with (decline-reason.ts). */
  declined: (PartStamp & { stage: "raised" | "signed-off";
    reason: string }) | null;
  withdrawn: PartStamp | null;
}

export interface PartSettingsVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
  /** Shortest request, in minutes. */
  minMinutes: number;
  /** False: halves only, no from/to times. */
  hoursAllowed: boolean;
}

export interface PartSlice {
  partSettings: PartSettingsVersion[];
  partRequests: PartRequest[];
}

export const PARTLEAVE_INITIAL: PartSlice = { partSettings: [],
  partRequests: [] };

/** The working day starts at 08:00 in the demo. */
export const DAY_START = 480;
export const MAX_REASON = 200;
export const MIN_CHOICES: readonly number[] = [30, 60, 90, 120];

export type PartSetting = Pick<PartSettingsVersion, "enabled" |
  "minMinutes" | "hoursAllowed">;

export const DEFAULT_PART_SETTING: PartSetting = { enabled: true,
  minMinutes: 60, hoursAllowed: true };

export const partSettingOf = (s: Pick<PartSlice, "partSettings">):
  PartSetting => {
  const v = s.partSettings.at(-1);
  return v === undefined ? DEFAULT_PART_SETTING : { enabled: v.enabled,
    minMinutes: v.minMinutes, hoursAllowed: v.hoursAllowed };
};

/** A request that still takes up the day. */
export const isLive = (r: PartRequest): boolean => r.status === "raised" ||
  r.status === "signed-off" || r.status === "booked";

export interface PartContext {
  standard: number;
  wholeDayLeave: boolean;
  worked: number;
}

export type PartAction =
  | { type: "pl-settings"; by: string; on: string; enabled: boolean;
    minMinutes: number; hoursAllowed: boolean }
  | { type: "pl-raise"; employeeId: string; date: string;
    kind: PartleaveKind; from: number | null; to: number | null;
    leaveType: PartLeaveType; reason: string; ctx: PartContext;
    by: string; on: string }
  | { type: "pl-signoff"; id: string; by: string; on: string }
  | { type: "pl-book"; id: string; by: string; on: string }
  | { type: "pl-decline"; id: string; by: string; on: string;
    reason: string }
  | { type: "pl-withdraw"; id: string; by: string; on: string };

export const PARTLEAVE_ACTIONS = ["pl-settings", "pl-raise", "pl-signoff",
  "pl-book", "pl-decline", "pl-withdraw"] as const;

type Host = PartSlice & { role: Role; readOnly: boolean };

export const idOf = (n: number): string =>
  `PL-${String(n).padStart(4, "0")}`;

const clean = (t: string): string =>
  t.replace(/\s+/g, " ").trim().slice(0, MAX_REASON);

const swap = <S extends Host>(s: S, id: string,
  f: (r: PartRequest) => PartRequest): S => ({ ...s, partRequests:
  s.partRequests.map((r) => r.id === id ? f(r) : r) });

/** Whether a role may sign off (a manager for the team, HR, GM). */
const mayWork = (role: Role): boolean =>
  role === "manager" || role === "hr" || role === "gm";

export function reducePartleave<S extends Host>(s: S, a: PartAction): S {
  if (s.readOnly || s.role === "it") return s;
  const now = partSettingOf(s);
  const mine = "id" in a ? s.partRequests.find((r) => r.id === a.id)
    : undefined;
  switch (a.type) {
    case "pl-settings": {
      if (s.role !== "hr" && s.role !== "gm") return s;
      if (!MIN_CHOICES.includes(a.minMinutes)) return s;
      return { ...s, partSettings: [...s.partSettings, {
        version: s.partSettings.length + 1, by: a.by, on: a.on,
        enabled: a.enabled, minMinutes: a.minMinutes,
        hoursAllowed: a.hoursAllowed }] };
    }
    case "pl-raise": {
      if (!now.enabled || a.by !== a.employeeId) return s;
      if (a.date < a.on) return s;
      const span = { kind: a.kind, from: a.from, to: a.to };
      const others = s.partRequests.filter((r) => isLive(r) &&
        r.employeeId === a.employeeId && r.date === a.date)
        .flatMap((r) => {
          const window = partleaveWindow({ kind: r.kind, from: r.from,
            to: r.to }, r.standard, DAY_START);
          return window === null ? [] : [{ window, minutes: r.minutes }];
        });
      const c = partleaveCheck({ span, standard: a.ctx.standard,
        dayStart: DAY_START, minMinutes: now.minMinutes,
        hoursAllowed: now.hoursAllowed,
        wholeDayLeave: a.ctx.wholeDayLeave, others,
        worked: a.ctx.worked });
      if (!c.ok) return s;
      const row: PartRequest = { id: idOf(s.partRequests.length + 1),
        employeeId: a.employeeId, date: a.date, kind: a.kind,
        from: a.kind === "hours" ? a.from : null,
        to: a.kind === "hours" ? a.to : null, leaveType: a.leaveType,
        reason: clean(a.reason), minutes: partleaveMinutes(span,
          a.ctx.standard), standard: a.ctx.standard, status: "raised",
        raised: { by: a.by, on: a.on }, signedOff: null, booked: null,
        declined: null, withdrawn: null };
      return { ...s, partRequests: [...s.partRequests, row] };
    }
    case "pl-signoff": {
      if (mine === undefined || mine.status !== "raised") return s;
      if (!mayWork(s.role) || a.by === mine.employeeId) return s;
      return swap(s, a.id, (r) => ({ ...r, status: "signed-off",
        signedOff: { by: a.by, on: a.on } }));
    }
    case "pl-book": {
      if (mine === undefined || mine.status !== "signed-off") return s;
      if (s.role !== "hr" || a.by === mine.employeeId) return s;
      return swap(s, a.id, (r) => ({ ...r, status: "booked",
        booked: { by: a.by, on: a.on } }));
    }
    case "pl-decline": {
      // The one rule for a decline: no valid reason, no decline.
      if (!isDeclineReason(a.reason)) return s;
      if (mine === undefined) return s;
      if (mine.status !== "raised" && mine.status !== "signed-off") {
        return s;
      }
      if (!mayWork(s.role) || a.by === mine.employeeId) return s;
      // After sign-off only HR (who books) may decline.
      if (mine.status === "signed-off" && s.role !== "hr") return s;
      const stage = mine.status;
      const reason = cleanReason(a.reason);
      return swap(s, a.id, (r) => ({ ...r, status: "declined",
        declined: { by: a.by, on: a.on, stage, reason } }));
    }
    case "pl-withdraw": {
      if (mine === undefined || mine.employeeId !== a.by) return s;
      if (mine.status !== "raised" && mine.status !== "signed-off") {
        return s;
      }
      return swap(s, a.id, (r) => ({ ...r, status: "withdrawn",
        withdrawn: { by: a.by, on: a.on } }));
    }
  }
}
