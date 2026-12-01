import type { Emirate } from "@payroll/engine";

/**
 * The company's sales register as the demo knows it: fictional fee
 * income, one row per kind of supply per month, from the first month
 * the product holds (July 2026, the company's first tax period). The
 * treatment of each row is the company's own tag (the product never
 * decides which category a supply is in). Amounts are whole fils;
 * credit notes carry positive figures and are subtracted by the engine.
 */
export type SaleTreatment = "standard" | "zero-rated" | "exempt";

export interface Sale {
  id: string;
  /** Invoice or credit note date, ISO. */
  date: string;
  kind: "tax-invoice" | "credit-note";
  treatment: SaleTreatment;
  emirate: Emirate | null;
  /** English description; the Arabic is in the words. */
  what: "fees-az" | "fees-du" | "export" | "margin" | "credit";
  net: number;
  vat: number;
  /** A credit note that corrects an earlier period: its start. */
  corrects: string | null;
}

/** The months the register holds, oldest first. */
export const SALE_MONTHS: readonly string[] = ["2026-07", "2026-08",
  "2026-09", "2026-10"];

/** Monthly fee income, by kind (net, in fils). */
const MONTHLY: readonly [Sale["what"], SaleTreatment, Emirate | null,
  number][] = [
  ["fees-az", "standard", "AZ", 145_000_000],
  ["fees-du", "standard", "DU", 38_000_000],
  ["export", "zero-rated", null, 12_000_000],
  ["margin", "exempt", null, 61_000_000],
];

/** Small month-to-month movement, so the months are not identical. */
const STEP: readonly number[] = [0, 1_250_000, -830_000, 2_140_000];

const vatOf = (t: SaleTreatment, net: number): number =>
  t === "standard" ? Math.round(net / 20) : 0;

function monthRows(month: string, i: number): Sale[] {
  return MONTHLY.map(([what, treatment, emirate, base], k) => {
    const net = base + (k < 2 ? STEP[i] ?? 0 : 0);
    return { id: `SI-${month.replace("-", "")}-${String(k + 1)}`,
      date: `${month}-25`, kind: "tax-invoice", treatment, emirate, what,
      net, vat: vatOf(treatment, net), corrects: null };
  });
}

/** One credit note in August for a July fee billed twice. */
const CREDIT: Sale = { id: "CN-202608-1", date: "2026-08-12",
  kind: "credit-note", treatment: "standard", emirate: "DU",
  what: "credit", net: 400_000, vat: 20_000, corrects: null };

export const SALES: readonly Sale[] = [
  ...SALE_MONTHS.flatMap((m, i) => monthRows(m, i)),
  CREDIT,
].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

/** Rows dated inside [from, to]. */
export const salesIn = (from: string, to: string): Sale[] =>
  SALES.filter((x) => x.date >= from && x.date <= to);

/** Net sales (credit notes subtracted) in [from, to], in fils. */
export function netSales(from: string, to: string): number {
  return salesIn(from, to).reduce((n, x) =>
    n + (x.kind === "credit-note" ? -x.net : x.net), 0);
}
