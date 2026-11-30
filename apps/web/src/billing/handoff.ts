/**
 * The hand-over record from project billing to finance. Plain data
 * only (no package types, no bigint), so any module may import this
 * file and read the list; the billing module owns the records and
 * nothing outside it writes them. Money is integer fils held as a
 * number (always a safe integer); convert with `BigInt(x)` for the
 * engine's `Fils`.
 *
 * A record is a DRAFT until HR or the General manager marks it handed
 * over. Handing over only marks the record and writes the audit line:
 * it posts nothing, raises no invoice and changes no ledger. Whoever
 * builds invoicing reads `handedOver` and decides what to do with a
 * handed-over record; withdrawing one is billing's own step.
 */
export type HandoffStatus = "draft" | "handed-over" | "withdrawn";

/** How a part of a fil is settled when hours times a rate leaves one. */
export type RoundingMode = "half-up" | "half-even" | "down" | "up";

export interface HandoffLine {
  /** Employee id; the name is read from the people data. */
  person: string;
  /** Exact source of the hours: whole minutes. */
  minutes: number;
  /** `minutes` / 60 to two decimals, for reading; never summed. */
  hours: number;
  /** Rate per hour, integer fils. */
  rateFils: number;
  /** `minutes` times `rateFils` over 60, rounded by the record's
   * mode, integer fils. */
  amountFils: number;
  /** The timesheet entries behind the line, for the explain drawer. */
  entryIds: string[];
}

export interface InvoiceDraftHandoff {
  id: string;
  client: { id: string; name: string };
  project: { id: string; name: string };
  /** Month key `YYYY-MM`. */
  period: string;
  currency: "AED";
  rounding: RoundingMode;
  lines: HandoffLine[];
  /** Sum of the lines' `amountFils`, integer fils. */
  totalFils: number;
  /** Tax is shown only when the company's tax setup has a rate; it has
   * none today, so this is null and nothing is added. */
  tax: null;
  status: HandoffStatus;
  /** Only hours already signed off were counted. */
  signedOffOnly: boolean;
  createdBy: string;
  createdOn: string;
  handedBy: string | null;
  handedOn: string | null;
  withdrawnBy: string | null;
  withdrawnOn: string | null;
}

/** What a reader needs to list the records finance has been handed. */
export const handedOver = (all: readonly InvoiceDraftHandoff[]):
  InvoiceDraftHandoff[] => all.filter((h) => h.status === "handed-over");
