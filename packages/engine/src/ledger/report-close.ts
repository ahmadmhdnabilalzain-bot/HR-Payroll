import { EMIRATES, type Emirate } from "../tax/vat201-layout";
import { computeLedgerVat201, type PostedVatLine } from "../vat/box201";
import { ledgerFils } from "./money";
import type { TaxTreatment } from "./treatment";

/**
 * The period close checklist (spec 3.13, slice D), as pure assembly:
 * the service counts, this decides what each count means. It states
 * facts and open items. It never says a period is ready or
 * filing-ready; a named person closes the month, and a close needs a
 * second person (spec 3.11).
 */
export const CHECK_STATUSES = ["ok", "attention", "unavailable",
  "not-applicable"] as const;
export type CheckStatus = (typeof CHECK_STATUSES)[number];

export const CHECK_IDS = ["unposted-events", "posting-exceptions",
  "waiting-drafts", "waiting-closes", "lock-exceptions",
  "clearing-wrong-side", "statement-lines", "vat-period",
  "month-end-journals", "provision-tie-out"] as const;
export type CheckId = (typeof CHECK_IDS)[number];

export interface CheckItem {
  id: CheckId;
  status: CheckStatus;
  /** A count of open things; null when it cannot be counted. */
  count: number | null;
  /** Why, when the status is not a plain ok or attention. */
  detail: string | null;
  /** An unresolved item that stops the move to closed. */
  blocks: boolean;
}

/** The emirate names the entity table holds, to the VAT 201 codes. */
const EMIRATE_CODE: Readonly<Record<string, Emirate>> = {
  "abu-dhabi": "AZ", "dubai": "DU", "sharjah": "SH", "ajman": "AJ",
  "umm-al-quwain": "UQ", "ras-al-khaimah": "RK", "fujairah": "FU",
};
const KNOWN: readonly string[] = EMIRATES;

/** A posted line that carries a tax code, as SQL reads it. */
export interface VatLineFact {
  id: string;
  /** The tax code's direction. */
  direction: "input" | "output" | "both";
  /** Which column the line sits in; settles a `both` code. */
  side: "debit" | "credit";
  treatment: TaxTreatment;
  /** The line amount, debit minus credit. */
  signed: bigint;
  vat: bigint;
  /** A named person decided the line's tax. */
  decided: boolean;
}

export const VAT_STATUSES = ["not-applicable", "no-vat-lines",
  "needs-input", "awaiting-fta-entry", "proposal-complete"] as const;
export type VatStatus = (typeof VAT_STATUSES)[number];

export interface VatState {
  status: VatStatus;
  lineCount: number;
  undeterminedCount: number;
  problems: { code: string; count: number }[];
  /** Codes of the engine's open items (see engine/src/vat/unverified). */
  unverified: string[];
}

export interface VatStateInput {
  mode: "sub-ledger" | "books";
  emirate: string | null;
  periodStart: string;
  periodEnd: string;
  lines: readonly VatLineFact[];
}

const NONE: Omit<VatState, "status" | "lineCount"> = {
  undeterminedCount: 0, problems: [], unverified: [] };

function toPosted(l: VatLineFact, emirate: Emirate | null): PostedVatLine {
  const purchase = l.direction === "input" || (l.direction === "both"
    && l.side === "debit");
  // A sale is a credit; a purchase a debit; a note comes out negative.
  const net = ledgerFils(purchase ? l.signed : -l.signed);
  const vat = ledgerFils(net < 0n ? -l.vat : l.vat);
  return { id: l.id, direction: purchase ? "purchase" : "sale",
    treatment: l.treatment as PostedVatLine["treatment"], emirate, net, vat,
    decidedInputVat: purchase && l.decided ? vat : null,
    intraTaxGroup: false };
}

/**
 * The VAT state of one period. A sub-ledger entity keeps a tax analysis,
 * not a return (spec 3.7), so the answer is "not applicable" and the
 * engine's return working is not called. A books entity runs the lines
 * through `computeLedgerVat201` (a proposal, in the 2021 guide layout)
 * and reports what it still lacks. An undetermined code is left out of
 * the working and counted: a person must choose its treatment first.
 */
export function vatState(i: VatStateInput): VatState {
  if (i.mode === "sub-ledger") {
    return { status: "not-applicable", lineCount: i.lines.length, ...NONE };
  }
  if (i.lines.length === 0) {
    return { status: "no-vat-lines", lineCount: 0, ...NONE };
  }
  const code = i.emirate === null ? undefined : EMIRATE_CODE[i.emirate];
  const emirate = code !== undefined && KNOWN.includes(code) ? code : null;
  const undetermined = i.lines.filter((l) => l.treatment === "undetermined");
  const decided = i.lines.filter((l) => l.treatment !== "undetermined");
  const r = computeLedgerVat201({ periodStart: i.periodStart,
    periodEnd: i.periodEnd, lines: decided.map((l) => toPosted(l, emirate)),
    box2: { kind: "not-entered" }, box6: { kind: "not-entered" },
    box7: { kind: "not-entered" }, adjustments: {},
    refundRequested: false });
  const problems = r.problems.map((p) => ({ code: p.code,
    count: Math.max(p.lineIds.length, 1) }));
  const lacking = problems.filter((p) => p.code !== "FTA_BOX_NOT_ENTERED");
  const status: VatStatus = undetermined.length > 0 || lacking.length > 0
    ? "needs-input" : problems.length > 0 ? "awaiting-fta-entry"
      : "proposal-complete";
  return { status, lineCount: i.lines.length,
    undeterminedCount: undetermined.length, problems,
    unverified: r.unverified.map((u) => u.code) };
}

/** What the service counted for one entity and period. */
export interface CloseFacts {
  unpostedEvents: number;
  openExceptions: number;
  waitingDrafts: number;
  waitingCloses: number;
  lockExceptions: number;
  /** Clearing accounts that block the close and sit on the wrong side;
   * null when a hidden amount decides it. */
  clearingWrongSide: number | null;
  /** Unreconciled statement lines; null when no store holds them. */
  statementLines: number | null;
  /** Provision accounts whose ledger balance differs from the booked
   * month-end closing; null when the reader cannot compute it. */
  provisionDifferences?: number | null;
  vat: VatState;
}

function count(id: CheckId, n: number, detail: string,
  blocks = false): CheckItem {
  return { id, status: n === 0 ? "ok" : "attention", count: n,
    detail: n === 0 ? null : detail, blocks: n > 0 && blocks };
}

const unavailable = (id: CheckId, detail: string): CheckItem =>
  ({ id, status: "unavailable", count: null, detail, blocks: false });

/** The ten items, in the order a person works through them. */
export function buildChecklist(f: CloseFacts): CheckItem[] {
  const wrong: CheckItem = f.clearingWrongSide === null
    ? unavailable("clearing-wrong-side", "A hidden amount decides this; " +
      "someone holding view-pay-cost can read it")
    : count("clearing-wrong-side", f.clearingWrongSide,
      "A clearing account that blocks the close is on the wrong side",
      true);
  const lines: CheckItem = f.statementLines === null
    ? unavailable("statement-lines", "The ledger holds no statement " +
      "lines yet, so unreconciled lines cannot be counted here")
    : count("statement-lines", f.statementLines,
      "Statement lines are not yet matched");
  const vat: CheckItem = f.vat.status === "not-applicable"
    ? { id: "vat-period", status: "not-applicable", count: null,
      detail: "This entity keeps a tax analysis, not a return",
      blocks: false }
    : { id: "vat-period", status: f.vat.status === "needs-input"
      || f.vat.status === "awaiting-fta-entry" ? "attention" : "ok",
    count: f.vat.problems.length + f.vat.undeterminedCount,
    detail: f.vat.status === "proposal-complete" ? null
      : f.vat.status === "no-vat-lines" ? "No line carries a tax code"
        : "The engine's proposal still lacks input", blocks: false };
  return [
    count("unposted-events", f.unpostedEvents,
      "Signed-off events are waiting to be booked", true),
    count("posting-exceptions", f.openExceptions,
      "Events that could not be booked are waiting for a fix", true),
    count("waiting-drafts", f.waitingDrafts,
      "Manual journals are waiting for a sign-off or to be booked"),
    count("waiting-closes", f.waitingCloses,
      "A period close is waiting for a second person to sign it off"),
    count("lock-exceptions", f.lockExceptions,
      "A lock exception for this period is open"),
    wrong, lines, vat,
    unavailable("month-end-journals", "Accruals and depreciation runs " +
      "are not built yet; nothing here says they were done"),
    f.provisionDifferences === undefined || f.provisionDifferences === null
      ? unavailable("provision-tie-out", "The provision tie-out is read " +
        "where the company key is held; a close checks it")
      : count("provision-tie-out", f.provisionDifferences,
        "A provision account differs from the booked month-end closing",
        true),
  ];
}
