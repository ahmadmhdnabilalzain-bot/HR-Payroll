import {
  checkElement,
  EngineError,
  fils,
  type ElementFrequency,
  type ElementRule,
  type ElementSpan,
  type SplitPart,
  type TicketEvery,
  type TicketMode,
} from "@payroll/engine";

/**
 * Recurring, unit-based and formula pay elements (LEDGER 24da gap 28),
 * and the switches that let the next pay run read them. Plain data in
 * the demo store; every amount is in whole fils (a number, so the store
 * stays JSON). Nothing here reads a clock: every action carries its
 * date and author. The engine (packages/engine payroll/elements.ts)
 * does every sum.
 */
export type ElKind = "recurring" | "unit" | "air-ticket" |
  "basic-from-gross";

export const EL_KINDS: readonly ElKind[] = ["recurring", "unit",
  "air-ticket", "basic-from-gross"];

export const FREQUENCIES: readonly ElementFrequency[] = ["monthly",
  "quarterly", "half-yearly", "yearly", "biennial"];

export interface ElInput {
  employeeId: string;
  label: string;
  kind: ElKind;
  /** Fils: the amount, the rate per unit, the ticket value or the
   * gross, by kind. */
  amount: number;
  frequency: ElementFrequency;
  /** Unit elements: what one unit is ("visit", "shift"). */
  unit: string;
  /** Unit elements: units for the next run, in hundredths. */
  unitsX100: number;
  every: TicketEvery;
  mode: TicketMode;
  /** Basic from gross: the split, basic first; bps of 10000. */
  parts: SplitPart[];
  /** "YYYY-MM": the first month it applies (and its cycle's start). */
  start: string;
  end: string | null;
}

export interface Stamp { by: string; on: string }

export interface PayElementRec extends ElInput {
  id: string;
  created: Stamp;
  /** Each change, oldest first (who and when; the trail has what). */
  changes: Stamp[];
  ended: (Stamp & { month: string }) | null;
}

/** The two switches, versioned, newest last; never edited in place. */
export interface ElSetting extends Stamp {
  version: number;
  /** The next run reads the elements due in its month. Off by
   * default: the run's figures are unchanged until a client turns it
   * on. */
  useInNextRun: boolean;
  /** The contribution lines by days worked are shown. Off by default. */
  showContrib: boolean;
}

export interface ElState {
  items: PayElementRec[];
  seq: number;
  settings: ElSetting[];
}

export interface ElSlice { payElements: ElState }

export const DEFAULT_PARTS: SplitPart[] = [
  { code: "basic", label: "Basic salary", bps: 6000 },
  { code: "housing", label: "Housing", bps: 2500 },
  { code: "transport", label: "Transport", bps: 1500 },
];

const SAMPLE: Stamp = { by: "", on: "2026-10-01T09:00:00+04:00" };

const sample = (id: string, i: Partial<ElInput> & Pick<ElInput,
  "employeeId" | "label" | "kind" | "amount" | "start">)
  : PayElementRec => ({ frequency: "monthly", unit: "", unitsX100: 0,
  every: "yearly", mode: "spread", parts: DEFAULT_PARTS, end: null, ...i,
  id, created: SAMPLE, changes: [], ended: null });

/**
 * Four sample elements set up with the demo (one of each kind). They
 * change no figure while the switch is off (the default).
 */
export const EL_INITIAL: ElSlice = { payElements: { seq: 5, settings: [],
  items: [
    sample("PE-0001", { employeeId: "emp-012", label: "Quarterly " +
      "performance pay", kind: "recurring", amount: 150_000,
    frequency: "quarterly", start: "2026-08" }),
    sample("PE-0002", { employeeId: "emp-020", label: "Site visits",
      kind: "unit", amount: 7_500, unit: "visit", unitsX100: 600,
      start: "2026-11" }),
    sample("PE-0003", { employeeId: "emp-023", label: "Air ticket " +
      "allowance", kind: "air-ticket", amount: 240_000, every: "biennial",
    mode: "spread", start: "2026-01" }),
    sample("PE-0004", { employeeId: "emp-031", label: "Basic from " +
      "agreed gross", kind: "basic-from-gross", amount: 2_355_000,
    start: "2026-11" }),
  ] } };

/** The switches in force (both off until a version is saved). */
export function settingOf(s: ElSlice): Pick<ElSetting, "useInNextRun" |
  "showContrib"> {
  const v = s.payElements.settings.at(-1);
  return { useInNextRun: v?.useInNextRun === true,
    showContrib: v?.showContrib === true };
}

/** The engine's rule for a record. */
export function ruleOf(i: ElInput): ElementRule {
  const amount = fils(BigInt(i.amount));
  switch (i.kind) {
    case "recurring": return { kind: "recurring", amount,
      frequency: i.frequency };
    case "unit": return { kind: "unit", rate: amount, unit: i.unit };
    case "air-ticket": return { kind: "air-ticket", ticketValue: amount,
      every: i.every, mode: i.mode };
    case "basic-from-gross": return { kind: "basic-from-gross",
      gross: amount, parts: i.parts };
  }
}

export const spanOf = (i: ElInput): ElementSpan =>
  ({ start: i.start, end: i.end });

export type ElWhy = "label" | "person" | "amount" | "start" | "end" |
  "unit" | "units" | "parts" | "ended" | "not-found" | "seat";

/** Why an input cannot be saved, or null. */
export function whyNotInput(i: ElInput): ElWhy | null {
  const label = i.label.trim();
  if (label.length < 2 || label.length > 60) return "label";
  if (i.employeeId === "") return "person";
  if (!Number.isSafeInteger(i.amount) || i.amount <= 0) return "amount";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(i.start)) return "start";
  if (i.end !== null && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(i.end) ||
    i.end < i.start)) return "end";
  if (i.kind === "unit" && i.unit.trim().length < 2) return "unit";
  if (!Number.isSafeInteger(i.unitsX100) || i.unitsX100 < 0) {
    return "units";
  }
  try {
    checkElement(ruleOf(i), spanOf(i));
  } catch (e) {
    if (e instanceof EngineError) {
      return e.detail["field"]?.startsWith("parts") === true ? "parts"
        : "amount";
    }
    throw e;
  }
  return null;
}

export const isEnded = (r: PayElementRec): boolean => r.ended !== null;

/** "2026-11" from a month of the run (`year`, 1-based `month`). */
export const monthKeyOf = (year: number, month: number): string =>
  `${year}-${String(month).padStart(2, "0")}`;

export const blankInput = (start: string): ElInput => ({ employeeId: "",
  label: "", kind: "recurring", amount: 0, frequency: "quarterly",
  unit: "", unitsX100: 0, every: "yearly", mode: "spread",
  parts: DEFAULT_PARTS, start, end: null });

/** The editable part of a record. */
export const inputOf = (r: ElInput): ElInput => ({
  employeeId: r.employeeId, label: r.label, kind: r.kind,
  amount: r.amount, frequency: r.frequency, unit: r.unit,
  unitsX100: r.unitsX100, every: r.every, mode: r.mode,
  parts: r.parts.map((p) => ({ ...p })), start: r.start, end: r.end });
