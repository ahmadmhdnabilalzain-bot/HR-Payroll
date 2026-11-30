import type {
  LearnedRule,
  ReconPeriod,
  Resolution,
} from "./data/recon-types";
import type { Role } from "./state";
import { codeInitials } from "../tenant/workforce";

/**
 * Bank reconciliation, done during the demo (Pay > Bank reconciliation).
 * One slice, like expiry-state.ts: every entry names who, their role
 * and the demo's date, and has an undo. HR prepares; the General
 * manager signs off. None of it is a decision in the approvals inbox,
 * so it never feeds "Waiting for a decision". A signed-off period is
 * locked: every action on it returns the same state (so no audit line
 * is written) until the sign-off is taken back.
 */
export interface Who { by: string; role: Role; on: string }

export interface Loaded extends Who {
  file: string;
  /** Read from the Demo feed (LEDGER 24dj), not a picked file. */
  via?: "demo-feed";
}

export interface Signoff extends Who {
  /** A closed month from before the demo: its sign-off stays. */
  seed?: true;
}

export interface ReconState {
  loaded: Partial<Record<ReconPeriod, Loaded>>;
  /** `${period}|${exception id}` to how it was settled. */
  resolutions: Record<string, Resolution>;
  /** Statement line id to the expected item picked by hand. */
  manual: Record<string, string>;
  rules: LearnedRule[];
  /** Sent to the General manager. */
  ready: Partial<Record<ReconPeriod, Who>>;
  signed: Partial<Record<ReconPeriod, Signoff>>;
  /** Counter for rule ids (made in the reducer: StrictMode stays sound). */
  nextRule: number;
}

export interface ReconSlice { recon: ReconState }

export type ReconAction =
  | { type: "recon-load"; period: ReconPeriod; loaded: Loaded }
  | { type: "recon-unload"; period: ReconPeriod }
  | { type: "recon-resolve"; period: ReconPeriod;
    entries: { id: string; res: Resolution }[] }
  | { type: "recon-unresolve"; period: ReconPeriod; ids: string[] }
  | { type: "recon-match"; period: ReconPeriod; lineId: string;
    itemId: string }
  | { type: "recon-unmatch"; period: ReconPeriod; lineId: string }
  | { type: "recon-rule-add"; rule: Omit<LearnedRule, "id"> }
  | { type: "recon-rule-remove"; id: string }
  | { type: "recon-ready"; period: ReconPeriod; who: Who }
  | { type: "recon-unready"; period: ReconPeriod }
  | { type: "recon-sign"; period: ReconPeriod; who: Who }
  | { type: "recon-unsign"; period: ReconPeriod };

/** What was learned from September, so October opens already done. */
export const SEED_RULE: LearnedRule = { id: "rule-seed-fee",
  label: "Debits that say ACCOUNT MAINTENANCE FEE are bank charges",
  klass: "bank-only", direction: "debit",
  includes: "ACCOUNT MAINTENANCE FEE", maxFils: null,
  resolve: "bank-charge", by: "emp-028", on: "2026-09-30" };

const HR_SEP: Who = { by: "emp-028", role: "hr", on: "2026-09-30" };

export const RECON_INITIAL: ReconSlice = { recon: {
  loaded: { "2026-09": { ...HR_SEP,
    get file() { return `${codeInitials()}-PAYROLL-2026-09.csv`; } } },
  resolutions: {}, manual: {}, rules: [SEED_RULE],
  ready: { "2026-09": HR_SEP },
  signed: { "2026-09": { by: "emp-001", role: "gm", on: "2026-10-01",
    seed: true } },
  nextRule: 1 } };

/** The key one exception is stored under. */
export const resKey = (p: ReconPeriod, id: string): string => `${p}|${id}`;

/** True while the period is signed off (and so locked). */
export const isLocked = (s: ReconSlice, p: ReconPeriod): boolean =>
  s.recon.signed[p] !== undefined;

function drop<T>(r: Partial<Record<ReconPeriod, T>>, p: ReconPeriod)
  : Partial<Record<ReconPeriod, T>> {
  const { [p]: _gone, ...rest } = r;
  return rest;
}

function put(s: ReconSlice, r: Partial<ReconState>): ReconSlice {
  return { ...s, recon: { ...s.recon, ...r } };
}

export function reduceRecon<S extends ReconSlice>(s: S, a: ReconAction): S {
  const r = s.recon;
  const period = "period" in a ? a.period : null;
  if (period !== null && a.type !== "recon-unsign" &&
    r.signed[period] !== undefined) return s;
  switch (a.type) {
    case "recon-load":
      return put(s, { loaded: { ...r.loaded, [a.period]: a.loaded } }) as S;
    case "recon-unload": {
      const gone = Object.keys(r.resolutions)
        .filter((k) => k.startsWith(`${a.period}|`));
      return put(s, { loaded: drop(r.loaded, a.period),
        ready: drop(r.ready, a.period),
        resolutions: Object.fromEntries(Object.entries(r.resolutions)
          .filter(([k]) => !gone.includes(k))) }) as S;
    }
    case "recon-resolve":
      return put(s, { ready: drop(r.ready, a.period),
        resolutions: { ...r.resolutions, ...Object.fromEntries(
          a.entries.map((e) => [resKey(a.period, e.id), e.res])) } }) as S;
    case "recon-unresolve":
      return put(s, { ready: drop(r.ready, a.period),
        resolutions: Object.fromEntries(Object.entries(r.resolutions)
          .filter(([k]) => !a.ids.some((i) =>
            k === resKey(a.period, i)))) }) as S;
    case "recon-match":
      return put(s, { ready: drop(r.ready, a.period),
        manual: { ...r.manual, [a.lineId]: a.itemId } }) as S;
    case "recon-unmatch": {
      const { [a.lineId]: _gone, ...rest } = r.manual;
      return put(s, { manual: rest }) as S;
    }
    case "recon-rule-add":
      return put(s, { rules: [...r.rules, { ...a.rule,
        id: `rule-new-${String(r.nextRule)}` }],
      nextRule: r.nextRule + 1 }) as S;
    case "recon-rule-remove":
      return put(s, { rules: r.rules.filter((x) => x.id !== a.id) }) as S;
    case "recon-ready":
      return put(s, { ready: { ...r.ready, [a.period]: a.who } }) as S;
    case "recon-unready":
      return put(s, { ready: drop(r.ready, a.period) }) as S;
    case "recon-sign":
      return put(s, { signed: { ...r.signed, [a.period]: a.who } }) as S;
    case "recon-unsign":
      return r.signed[a.period]?.seed === true ? s
        : put(s, { signed: drop(r.signed, a.period) }) as S;
  }
}
