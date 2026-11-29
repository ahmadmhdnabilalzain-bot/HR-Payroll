import { addDays, daysBetween, fils, type Fils } from "@payroll/engine";

/**
 * Per-diem and business-travel settler, limited (docs/specs/2026-11-29-
 * intel-pay.md, section 8). From an approved business trip and the
 * company's own rate table: the per-diem, the days to mark "Business
 * travel" and an expense DRAFT. The product holds no rates of its own:
 * every rate is entered by a person with its source, and the seeded
 * rows are marked as demo samples. VAT and corporate-tax treatment of
 * per diems is NOT MODELLED (not found in the research, V19 and Q26).
 */

export const NOT_MODELLED = "VAT and corporate-tax treatment of per diems " +
  "is not modelled: no rule was found in the research. Nothing here says " +
  "a per diem is tax-free or deductible.";

export const SAMPLE_SOURCE = "Demo sample, not a published or company rate";

export interface BusinessTrip {
  id: string;
  employeeId: string;
  destination: string;
  from: string;
  to: string;
  purpose: string;
  approvedBy: string;
  approvedOn: string;
}

export const BUSINESS_TRIPS: readonly BusinessTrip[] = [
  { id: "tr-1", employeeId: "emp-021", destination: "Muscat",
    from: "2026-11-03", to: "2026-11-05", purpose: "Credit committee visit",
    approvedBy: "emp-001", approvedOn: "2026-10-21" },
  { id: "tr-2", employeeId: "emp-016", destination: "Mumbai",
    from: "2026-11-09", to: "2026-11-13", purpose: "Vendor review",
    approvedBy: "emp-001", approvedOn: "2026-10-22" },
  { id: "tr-3", employeeId: "emp-024", destination: "London",
    from: "2026-11-16", to: "2026-11-19", purpose: "Regulator meeting",
    approvedBy: "emp-001", approvedOn: "2026-10-23" },
  { id: "tr-4", employeeId: "emp-030", destination: "Singapore",
    from: "2026-12-01", to: "2026-12-04", purpose: "Systems conference",
    approvedBy: "emp-001", approvedOn: "2026-10-26" },
];

export interface PerDiemRate {
  destination: string;
  perDay: Fils;
  source: string;
  enteredBy: string;
  enteredOn: string;
}

const rate = (destination: string, aed: number): PerDiemRate => ({
  destination, perDay: fils(BigInt(aed) * 100n), source: SAMPLE_SOURCE,
  enteredBy: "emp-028", enteredOn: "2026-10-01" });

/** The company's table (DATA). Singapore has no row on purpose. */
export const SEED_RATES: readonly PerDiemRate[] = [
  rate("Muscat", 300), rate("Mumbai", 350), rate("London", 700),
];

export type DayCountRule = "inclusive" | "nights";

/** Days to pay: each calendar day away, or the nights away. */
export function perDiemDays(r: BusinessTrip, rule: DayCountRule): number {
  const span = daysBetween(r.from, r.to);
  return rule === "inclusive" ? span + 1 : span;
}

export interface ExpenseDraft {
  requestId: string;
  title: string;
  lines: { label: string; amount: Fils }[];
  total: Fils;
  note: string;
}

export interface Settlement {
  request: BusinessTrip;
  rate: PerDiemRate | null;
  days: number;
  /** Null while there is no rate: it cannot be settled. */
  total: Fils | null;
  /** The days to show as "Business travel". */
  travelDays: string[];
  draft: ExpenseDraft | null;
  blocked: string | null;
}

export function settleTrip(r: BusinessTrip,
  rates: readonly PerDiemRate[], rule: DayCountRule): Settlement {
  const found = [...rates].reverse().find((x) => x.destination ===
    r.destination) ?? null;
  const days = perDiemDays(r, rule);
  const span = daysBetween(r.from, r.to);
  const travelDays = Array.from({ length: span + 1 }, (_, i) =>
    addDays(r.from, i));
  if (found === null) {
    return { request: r, rate: null, days, total: null, travelDays,
      draft: null, blocked: `No per-diem rate is entered for ${
        r.destination}. Enter a rate with its source.` };
  }
  const total = fils(found.perDay * BigInt(days));
  return { request: r, rate: found, days, total, travelDays, blocked: null,
    draft: { requestId: r.id, title: `Per diem, ${r.destination}, ${
      r.from} to ${r.to}`, lines: [{ label: `${String(days)} day(s) at the ` +
      `${r.destination} rate`, amount: total }], total,
    note: NOT_MODELLED } };
}
