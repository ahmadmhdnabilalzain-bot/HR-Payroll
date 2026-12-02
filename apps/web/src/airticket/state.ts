import type { AirticketCabin, AirticketClaimState } from "@payroll/engine";
import { airticketAfterSignOff } from "@payroll/engine";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { Role } from "../demo/state";

/**
 * Air ticket slice (EXP-017). Nothing here reads a clock: every action
 * carries its own date and author. Money is whole fils as a plain
 * number (it must survive the store's JSON). Settings and a person's
 * entitlement are versioned, newest last; nothing is edited in place.
 */
export interface AtTerms {
  everyMonths: number;
  cabin: AirticketCabin;
  route: string;
  /** Whole fils, for everyone covered, for one cycle. */
  allowance: number;
  self: boolean;
  spouse: boolean;
  children: number;
  /** Client policy, not law. Null: accrual never lapses. */
  forfeitAfterMonths: number | null;
  /** Client policy. Off unless the client says so. */
  cashInLieu: boolean;
}

/** Company default for everyone from `minGrade` upwards. */
export interface AtBand { minGrade: number; terms: AtTerms }

export interface AtSettingsVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
  bands: AtBand[];
}

export interface AtEntitlementVersion {
  version: number;
  by: string;
  on: string;
  /** Accrual starts here (the contract start unless HR says else). */
  start: string;
  terms: AtTerms;
}

export interface AtSign { by: string; on: string; role: Role }

export interface AtClaim {
  id: string;
  employeeId: string;
  /** The date of travel. */
  date: string;
  route: string;
  /** Whole fils. */
  amount: number;
  fileName: string | null;
  /** Id of an existing travel request (read-only reference). */
  requestId: string | null;
  raisedOn: string;
  raisedBy: string;
  state: AirticketClaimState;
  signs: AtSign[];
  decided: AtSign | null;
  /** Why it was declined; "" when it was not declined. */
  declineReason: string;
}

export interface AirticketSlice {
  atSettings: AtSettingsVersion[];
  atEntitlements: Record<string, AtEntitlementVersion[]>;
  atClaims: AtClaim[];
  atNext: number;
}

export type AirticketAction =
  | { type: "at-settings"; by: string; on: string; enabled: boolean;
    bands: AtBand[] }
  | { type: "at-entitle"; employeeId: string; by: string; on: string;
    start: string; terms: AtTerms }
  | { type: "at-claim"; employeeId: string; by: string; on: string;
    date: string; route: string; amount: number;
    fileName: string | null; requestId: string | null }
  | { type: "at-claim-sign"; id: string; by: string; on: string;
    role: Role }
  | { type: "at-claim-decline"; id: string; by: string; on: string;
    role: Role; reason: string }
  | { type: "at-claim-book"; id: string; by: string; on: string;
    role: Role }
  | { type: "at-link"; id: string; requestId: string | null;
    by: string; on: string };

export const AIRTICKET_INITIAL: AirticketSlice = { atSettings: [],
  atEntitlements: {}, atClaims: [], atNext: 1 };

export const claimId = (n: number): string => `atc-${n}`;

/** Neutral demo policy used until a version is saved: one band for
 * every grade, a yearly economy ticket for the employee. A fictional
 * contract term, not a rule; HR replaces it with a saved version. */
export const DEFAULT_BANDS: readonly AtBand[] = [{ minGrade: 1, terms: {
  everyMonths: 12, cabin: "economy", route: "Home country",
  allowance: 300000, self: true, spouse: false, children: 0,
  forfeitAfterMonths: null, cashInLieu: false } }];

/** On unless a saved version switches it off. */
export const atEnabled = (s: Pick<AirticketSlice, "atSettings">): boolean =>
  s.atSettings.at(-1)?.enabled !== false;

export const atBandsOf = (s: Pick<AirticketSlice, "atSettings">):
  AtBand[] => s.atSettings.at(-1)?.bands ?? [...DEFAULT_BANDS];

const open = (c: AtClaim): boolean => c.state !== "booked" &&
  c.state !== "declined";

export function reduceAirticket<S extends AirticketSlice>(s: S,
  a: AirticketAction): S {
  const upd = (id: string, f: (c: AtClaim) => AtClaim): S => ({ ...s,
    atClaims: s.atClaims.map((c) => c.id === id ? f(c) : c) });
  const find = (id: string): AtClaim | undefined =>
    s.atClaims.find((c) => c.id === id);
  switch (a.type) {
    case "at-settings":
      return { ...s, atSettings: [...s.atSettings, { version:
        s.atSettings.length + 1, by: a.by, on: a.on, enabled: a.enabled,
      bands: a.bands }] };
    case "at-entitle": {
      const old = s.atEntitlements[a.employeeId] ?? [];
      return { ...s, atEntitlements: { ...s.atEntitlements,
        [a.employeeId]: [...old, { version: old.length + 1, by: a.by,
          on: a.on, start: a.start, terms: a.terms }] } };
    }
    case "at-claim": {
      if (a.amount <= 0 || !Number.isInteger(a.amount)) return s;
      const claim: AtClaim = { id: claimId(s.atNext),
        employeeId: a.employeeId, date: a.date, route: a.route,
        amount: a.amount, fileName: a.fileName, requestId: a.requestId,
        raisedOn: a.on, raisedBy: a.by, state: "waiting-manager",
        signs: [], decided: null, declineReason: "" };
      return { ...s, atClaims: [...s.atClaims, claim],
        atNext: s.atNext + 1 };
    }
    case "at-claim-sign": {
      const c = find(a.id);
      const next = c === undefined ? null : airticketAfterSignOff(c.state);
      if (c === undefined || next === null) return s;
      return upd(a.id, (x) => ({ ...x, state: next, signs: [...x.signs,
        { by: a.by, on: a.on, role: a.role }] }));
    }
    case "at-claim-decline": {
      const c = find(a.id);
      // The one rule for every decline: no valid reason, no decline.
      if (c === undefined || !open(c) || !isDeclineReason(a.reason)) {
        return s;
      }
      return upd(a.id, (x) => ({ ...x, state: "declined",
        decided: { by: a.by, on: a.on, role: a.role },
        declineReason: cleanReason(a.reason) }));
    }
    case "at-claim-book": {
      const c = find(a.id);
      if (c === undefined || c.state !== "ready-to-book") return s;
      return upd(a.id, (x) => ({ ...x, state: "booked",
        decided: { by: a.by, on: a.on, role: a.role } }));
    }
    case "at-link":
      return find(a.id) === undefined ? s
        : upd(a.id, (x) => ({ ...x, requestId: a.requestId }));
  }
}
