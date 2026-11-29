import { addDays, isValidIsoDate } from "../dates";
import { EngineError } from "../errors";
import { selectPack } from "../rules/select";
import type { RulePack } from "../rules/types";
import { intParam } from "../tax/params";
import { VAT_LEDGER_PACKS } from "./pack";
import { flagsOf, type Proposed, type UnverifiedCode } from "./unverified";

/** DL 25: the events that can fix the time of a supply. */
export const SUPPLY_EVENTS = ["goods-transferred", "goods-available",
  "installation-completed", "import-date", "services-completed",
  "payment-received", "invoice-issued"] as const;
export type SupplyEvent = (typeof SUPPLY_EVENTS)[number];

/** DL 26(1): the events for a supply under a periodic contract. */
export const PERIODIC_EVENTS = ["invoice-issued", "maturity-date",
  "payment-received", "year-lapsed"] as const;
export type PeriodicEvent = (typeof PERIODIC_EVENTS)[number];

export interface TaxPoint<E extends string> extends Proposed {
  /** The earlier date of the events given. */
  date: string;
  event: E;
  /** The payment came first, so it fixes the supply (DL 25). */
  advancePayment: boolean;
}

function earliest<E extends string>(order: readonly E[],
  given: Readonly<Partial<Record<E, string>>>):
  { date: string; event: E } {
  let best: { date: string; event: E } | null = null;
  for (const event of order) {
    const date = given[event];
    if (date === undefined) continue;
    if (!isValidIsoDate(date)) {
      throw new EngineError("INVALID_DATE", "Event dates are ISO dates",
        { event, value: date });
    }
    if (best === null || date < best.date) best = { date, event };
  }
  if (best === null) {
    throw new EngineError("NO_EVENT", "At least one supply event is needed");
  }
  return best;
}

function point<E extends string>(order: readonly E[],
  given: Readonly<Partial<Record<E, string>>>, extra: UnverifiedCode[]):
  TaxPoint<E> {
  const best = earliest(order, given);
  const advance = best.event === "payment-received";
  const codes = advance ? [...extra, "TAX_POINT_ADVANCE_EXTENT" as const]
    : extra;
  return { status: "proposed", ...best, advancePayment: advance,
    unverified: flagsOf(codes) };
}

/**
 * Time of supply, DL 25: the earlier date of the events given. Ties
 * go to the first event in the list order; the date is the same.
 */
export function timeOfSupply(
  events: Readonly<Partial<Record<SupplyEvent, string>>>,
): TaxPoint<SupplyEvent> {
  return point(SUPPLY_EVENTS, events, []);
}

/**
 * Time of supply for a periodic contract, DL 26(1): the earliest of
 * invoice issue, the maturity date of the amount on the invoice,
 * payment, and the day a year has lapsed. The caller supplies that
 * last day, since the note does not quote what the year runs from.
 */
export function periodicTimeOfSupply(
  events: Readonly<Partial<Record<PeriodicEvent, string>>>,
): TaxPoint<PeriodicEvent> {
  const extra: UnverifiedCode[] = events["year-lapsed"] === undefined ? []
    : ["TAX_POINT_PERIODIC_YEAR_ANCHOR"];
  return point(PERIODIC_EVENTS, events, extra);
}

export type IssueKind = "tax-invoice" | "simplified" | "summary";

export interface IssueDeadline extends Proposed {
  deadline: string;
  kind: IssueKind;
}

/**
 * Last day to issue a document. A tax invoice: 14 days from the supply
 * (DL 67(1), ER 59(13)); a simplified invoice: the day of supply; a
 * summary invoice: 14 days from the end of the month (ER 59(6),
 * 59(13)(b)). Calendar days, the stricter reading, flagged when an
 * electronic invoice is in play (Q2). The day counts come from the pack.
 */
export function issueDeadline(
  input: { kind: IssueKind; supplyDate: string;
    summaryMonthEnd?: string; eInvoice: boolean },
  packs: readonly RulePack[] = VAT_LEDGER_PACKS,
): IssueDeadline {
  const pack = selectPack(packs, input.supplyDate);
  const days = Number(intParam(pack, "invoiceIssueDays", undefined, 0).v);
  const monthDays = Number(intParam(pack,
    "summaryInvoiceDaysAfterMonthEnd", undefined, 0).v);
  let deadline: string;
  if (input.kind === "tax-invoice") deadline = addDays(input.supplyDate, days);
  else if (input.kind === "simplified") deadline = input.supplyDate;
  else {
    if (input.summaryMonthEnd === undefined) {
      throw new EngineError("MISSING_MONTH_END",
        "A summary invoice needs the end of the month");
    }
    deadline = addDays(input.summaryMonthEnd, monthDays);
  }
  const codes: UnverifiedCode[] = [];
  if (input.eInvoice) codes.push("ISSUE_DEADLINE_CONFLICT");
  // Simplified and summary invoices rest on ER 59 from the older PDF.
  if (input.kind !== "tax-invoice") codes.push("TEXT_VERSION_ER59_60");
  return { status: "proposed", deadline, kind: input.kind,
    unverified: flagsOf(codes) };
}

/** True when the deadline has passed on `asOf`. */
export function isOverdue(deadline: string, asOf: string): boolean {
  return asOf > deadline;
}
