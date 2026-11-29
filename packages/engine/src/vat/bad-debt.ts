import { addDays, parseIsoDate } from "../dates";
import { addMonthsClamped } from "../employment/calendar";
import { EngineError } from "../errors";
import { LEDGER_ZERO, ledgerMulDiv, type LedgerFils }
  from "../ledger/money";
import { selectPack } from "../rules/select";
import type { RulePack } from "../rules/types";
import { intParam } from "../tax/params";
import { VAT_LEDGER_PACKS } from "./pack";
import { flagsOf, type Proposed, type UnverifiedCode } from "./unverified";

/** The four facts DL 64 asks of the supplier, as the note quotes it. */
export interface BadDebtConditions {
  /** The tax was charged and paid to the Authority. */
  taxCharged: boolean;
  /** The consideration is written off in the accounts. */
  writtenOff: boolean;
  /** The recipient has been notified. */
  recipientNotified: boolean;
}

export interface BadDebtInput {
  supplyDate: string;
  asOf: string;
  /** Tax charged on the supply, and the consideration it was on. */
  vatOnSupply: LedgerFils;
  consideration: LedgerFils;
  /** The part of the consideration written off, or left unpaid. */
  amountOutstanding: LedgerFils;
  conditions: BadDebtConditions;
}

export type BadDebtStatus = "candidate" | "not-yet" | "conditions-missing";

export interface BadDebtResult extends Proposed {
  position: BadDebtStatus;
  /** The first day on which "more than six months" has passed. */
  eligibleFrom: string;
  /** Supplier: proposed reduction of output tax (rounded down). */
  supplierRelief: LedgerFils;
  /** Recipient: proposed reversal of input tax (rounded up). */
  recipientReversal: LedgerFils;
  missing: string[];
}

function checkAmounts(i: BadDebtInput): void {
  const bad = i.consideration <= 0n || i.vatOnSupply < 0n ||
    i.amountOutstanding < 0n || i.amountOutstanding > i.consideration;
  if (bad) {
    throw new EngineError("INVALID_AMOUNT",
      "Consideration must be above zero and the outstanding amount " +
      "between zero and the consideration");
  }
}

function missingOf(c: BadDebtConditions): string[] {
  const out: string[] = [];
  if (!c.taxCharged) out.push("TAX_CHARGED_AND_PAID");
  if (!c.writtenOff) out.push("WRITTEN_OFF_IN_ACCOUNTS");
  if (!c.recipientNotified) out.push("RECIPIENT_NOTIFIED");
  return out;
}

/**
 * Bad debt relief, DL 64: output tax may be reduced if the tax was
 * charged and paid, the consideration is written off, MORE than six
 * months have passed since the date of supply and the recipient is
 * notified. The recipient reduces input tax if the amount stays unpaid
 * for over six months and it is notified. The months come from the
 * pack. The part relieved on a partial write-off is not in the note:
 * it is proposed pro rata, rounded in the direction that claims less.
 */
export function badDebtRelief(
  input: BadDebtInput,
  packs: readonly RulePack[] = VAT_LEDGER_PACKS,
): BadDebtResult {
  checkAmounts(input);
  const pack = selectPack(packs, input.supplyDate);
  const months = Number(intParam(pack, "badDebtMonths", undefined, 0).v);
  const sixDate = addMonthsClamped(input.supplyDate, months);
  const clamped = parseIsoDate(sixDate).d !==
    parseIsoDate(input.supplyDate).d;
  const eligibleFrom = addDays(sixDate, 1);
  const missing = missingOf(input.conditions);
  const elapsed = input.asOf >= eligibleFrom;
  const position: BadDebtStatus = missing.length > 0 ? "conditions-missing"
    : elapsed ? "candidate" : "not-yet";
  const codes: UnverifiedCode[] = ["BAD_DEBT_TEXT_PARTIAL",
    "BAD_DEBT_RECIPIENT_CLOCK_START"];
  if (clamped) codes.push("MONTH_END_CLAMP");
  const relief = position === "candidate";
  return {
    status: "proposed", position, eligibleFrom, missing,
    supplierRelief: relief ? ledgerMulDiv(input.vatOnSupply,
      input.amountOutstanding, input.consideration, "DOWN") : LEDGER_ZERO,
    recipientReversal: elapsed && input.conditions.recipientNotified
      ? ledgerMulDiv(input.vatOnSupply,
      input.amountOutstanding, input.consideration, "UP") : LEDGER_ZERO,
    unverified: flagsOf(codes),
  };
}
