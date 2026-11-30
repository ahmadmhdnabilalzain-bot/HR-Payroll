import type { SubCycle } from "@payroll/engine";

/**
 * Subscriptions and recurring billing in the demo: contracts with plans,
 * billing cycles, draft invoices through Sales invoicing, renewals,
 * pauses, plan changes, and revenue spread over the term. Plain data and
 * pure functions. Money is whole fils in an integer, never a float.
 * Nothing here sends a document or takes a payment: every invoice is a
 * DRAFT in Sales invoicing until a second person signs it off there.
 */
export type Fils = number;
export type Cycle = SubCycle;
export const CYCLES: readonly Cycle[] = ["monthly", "quarterly", "annual"];
export const MAX_FILS = 1_000_000_000_000;
export const MAX_TERM = 120;
/** Tax codes a plan may carry (the same set Sales invoicing takes). */
export const PLAN_TAX = ["SR", "ZR", "EX"] as const;
export type PlanTax = (typeof PLAN_TAX)[number];

/** A plan: what is sold, how often it is billed and the net price per
 * cycle. Template plans are data (templates.ts); custom ones live in
 * the state. */
export interface Plan {
  id: string;
  name: string;
  nameAr: string;
  cycle: Cycle;
  /** Net price per cycle, before VAT. */
  price: Fils;
  /** The usual term in months. */
  termMonths: number;
  taxCode: PlanTax;
  templateId: string;
}

/** The customer is a Sales customer when `id` is set; the name is kept
 * so the contract reads the same when Sales invoicing is off. */
export interface Party { id: string | null; name: string }

export type ContractState = "active" | "paused" | "cancelled";

export interface Pause { from: string; to: string | null; by: string }

export type ChangeKind = "upgrade" | "downgrade" | "switch";

export interface PlanChange {
  id: string;
  on: string;
  kind: ChangeKind;
  fromPlanId: string;
  toPlanId: string;
  fromPrice: Fils;
  toPrice: Fils;
  /** Whole days left in the billed period, and its length. */
  unusedDays: number;
  totalDays: number;
  credit: Fils;
  charge: Fils;
  /** Charged now (a bill) or carried to the next invoice (a credit). */
  billId: string | null;
  carried: Fils;
  by: string;
}

/** The last billed cycle: what proration reads. */
export interface Billed { from: string; to: string; price: Fils }

export interface Contract {
  id: string;
  /** "SUB-0003". */
  ref: string;
  party: Party;
  planId: string;
  planName: string;
  planNameAr: string;
  taxCode: PlanTax;
  /** The plan's template (or "custom"): it holds the reminder days. */
  templateId: string;
  cycle: Cycle;
  /** Net price per cycle now. */
  price: Fils;
  start: string;
  /** Period number k starts `k * months` after the anchor. */
  anchor: string;
  /** Periods billed so far on this anchor. */
  k: number;
  /** The first day after the term. */
  endDate: string;
  termMonths: number;
  cur: Billed | null;
  /** A credit carried from a downgrade, used on the next invoice. */
  credit: Fils;
  state: ContractState;
  pauses: Pause[];
  changes: PlanChange[];
  renewals: number;
  cancel: { date: string; reason: string; by: string } | null;
  note: string;
  /** Opening history from before the demo's window (not an action). */
  opening: boolean;
  by: string;
  on: string;
}

export interface Bill {
  id: string;
  contractId: string;
  kind: "cycle" | "change";
  /** The service days: `to` is the first day after. */
  from: string;
  to: string;
  gross: Fils;
  /** A carried credit used against this bill. */
  applied: Fils;
  /** What is invoiced, before VAT: gross less the credit used. */
  net: Fils;
  /** The Sales invoice draft made for it, once Sales makes it. */
  invoiceId: string | null;
  opening: boolean;
  by: string;
  on: string;
}

/** One month's slice of a bill's revenue, booked once. */
export interface Rec {
  id: string;
  billId: string;
  month: string;
  date: string;
  amount: Fils;
  run: string;
  by: string;
}

export interface RecRun {
  id: string;
  through: string;
  count: number;
  by: string;
  on: string;
}

export interface SubsState {
  contracts: Contract[];
  bills: Bill[];
  recs: Rec[];
  runs: RecRun[];
  plans: Plan[];
  next: { contract: number; bill: number; run: number; change: number;
    plan: number };
}

export interface SubsSlice { subs: SubsState }

export const docNo = (series: string, n: number): string =>
  `${series}-${String(n).padStart(4, "0")}`;
