import {
  addDays,
  addMonthsClamped,
  vatPeriods,
  type VatPeriod,
} from "@payroll/engine";
import type { Signed } from "../payrun/flow/chain";

/**
 * VAT and corporate tax return preparation (finance-b, tax): plain data
 * and pure helpers. The state holds only what people decided or typed:
 * the input tax each purchase claims, the boxes entered from the
 * authority's portal, the corporate tax adjustments and the relief
 * election, and the sign-off of each return. Every figure is worked out
 * again from the sources on each read (derive.ts). Money is whole fils
 * in a number (the state is saved as JSON).
 *
 * Nothing here files, sends or submits anything. A signed-off return is
 * "prepared for filing"; a named person types its figures into the
 * authority's portal.
 */
export type RetKind = "vat" | "ct";

export type Claim = "full" | "none";

/** Boxes 2, 6 and 7: entered from the authority's portal. */
export type PortalBox = "2" | "6" | "7";
export const PORTAL_BOXES: readonly PortalBox[] = ["2", "6", "7"];

export type PortalEntry =
  | { kind: "not-entered" }
  | { kind: "none"; by: string; on: string }
  | { kind: "entered"; amount: number; vat: number; by: string;
    on: string };

export type Effect = "add" | "deduct";

/** An adjustment to accounting profit, held as its own register line:
 * what it is (label), why (note), where the figure comes from (source). */
export interface CtAdj {
  id: string;
  label: string;
  note: string;
  source: string;
  amount: number;
  effect: Effect;
  by: string;
  on: string;
}

/** The three answers small business relief needs; null: not entered. */
export interface Sbr {
  elected: boolean;
  priorWithin: boolean | null;
  freeZoneOrMne: boolean | null;
}

export interface Declined {
  by: string;
  on: string;
  reason: string;
  step: number;
}

/** One return's sign-off: preparer, reviewer, General manager. */
export interface RetSign {
  signs: (Signed | null)[];
  declined: Declined | null;
}

export interface PdfMade {
  ret: RetKind;
  key: string;
  lang: "en" | "ar";
  by: string;
  on: string;
}

export interface TaxState {
  /** Purchase document id to the input tax it claims. */
  claims: Record<string, Claim>;
  /** "vat:<period start>:<box>" to what was entered. */
  portal: Record<string, PortalEntry>;
  /** "ct:<period start>" to its adjustments. */
  adjs: Record<string, CtAdj[]>;
  sbr: Record<string, Sbr>;
  /** "vat:<start>" or "ct:<start>" to its sign-off. */
  signs: Record<string, RetSign>;
  pdfs: PdfMade[];
  seq: number;
}

export interface TaxSlice {
  taxReturns: TaxState;
}

export const TAX_INITIAL: TaxSlice = { taxReturns: { claims: {},
  portal: {}, adjs: {}, sbr: {}, signs: {}, pdfs: [], seq: 1 } };

export const MAX_LABEL = 120;
export const MAX_REASON = 300;

/** The company's first tax period (VAT and corporate tax) starts here:
 * a fictional financial year from 1 July. VAT is filed quarterly. */
export const FIRST_PERIOD = "2026-07-01";
export const VAT_MONTHS = 3;
export const CT_MONTHS = 12;

/** The latest VAT period that has ended on or before `asOf`. */
export function vatPeriodOf(asOf: string): VatPeriod {
  const all = vatPeriods(FIRST_PERIOD, VAT_MONTHS, FIRST_PERIOD, asOf);
  const ended = all.filter((p) => p.end < asOf);
  return ended[ended.length - 1] ?? all[0]!;
}

/** The corporate tax period that holds `asOf` (the open year). */
export function ctPeriodOf(asOf: string): VatPeriod {
  let start = FIRST_PERIOD;
  while (addMonthsClamped(start, CT_MONTHS) <= asOf) {
    start = addMonthsClamped(start, CT_MONTHS);
  }
  return { start, end: addDays(addMonthsClamped(start, CT_MONTHS), -1) };
}

export const keyOf = (ret: RetKind, start: string): string =>
  `${ret}:${start}`;

export const portalKey = (start: string, box: PortalBox): string =>
  `vat:${start}:${box}`;

export const NO_SBR: Sbr = { elected: false, priorWithin: null,
  freeZoneOrMne: null };

export const blankSign = (): RetSign => ({ signs: [null, null, null],
  declined: null });

export const signOf = (t: TaxState, key: string): RetSign =>
  t.signs[key] ?? blankSign();

export type RetStage = "working" | "prepared" | "reviewed" | "signed-off";

/** Where a return is in its chain. */
export function stageOf(r: RetSign): RetStage {
  const done = r.signs.filter((x) => x !== null).length;
  return done === 0 ? "working" : done === 1 ? "prepared"
    : done === 2 ? "reviewed" : "signed-off";
}

/** True once the preparer has sent it: the workings are locked. */
export const locked = (r: RetSign): boolean => r.signs[0] !== null;

/** A label a person typed, trimmed and cut to length. */
export const cleanText = (t: string, max: number): string =>
  t.replace(/\s+/g, " ").trim().slice(0, max);

export const isFils = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= 1_000_000_000_000;
