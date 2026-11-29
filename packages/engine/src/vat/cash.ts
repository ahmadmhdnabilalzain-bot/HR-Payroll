import { ledgerFils, type LedgerFils } from "../ledger/money";
import { selectPack } from "../rules/select";
import type { RulePack } from "../rules/types";
import { VAT_LEDGER_PACKS } from "./pack";
import { flagsOf, type Proposed } from "./unverified";

export type PaymentMethod = "electronic" | "cash";

export interface CashCheck extends Proposed {
  flagged: boolean;
  limitKnown: boolean;
  /** True only when a limit was configured and the payment exceeds it. */
  blocksInputTax: boolean;
}

/**
 * ER 54(3): input tax is not deductible on a supply above an amount
 * set by Ministerial decision when paid in cash. The decision and its
 * amount are NOT FOUND (register SP03), so the limit is empty: a cash
 * payment is flagged for a person to look at and nothing is blocked.
 * A person who holds a cited decision may pass the limit in; only then
 * does a payment above it block the input tax.
 */
export function cashPaymentCheck(
  payment: { method: PaymentMethod; value: LedgerFils; onDate: string },
  limitOverrideFils: bigint | null = null,
  packs: readonly RulePack[] = VAT_LEDGER_PACKS,
): CashCheck {
  const pack = selectPack(packs, payment.onDate);
  const raw = pack.params["cashPaymentLimitFils"]?.value ?? null;
  const packLimit = typeof raw === "number" ? BigInt(raw) : null;
  const limit = limitOverrideFils ?? packLimit;
  const cash = payment.method === "cash";
  const above = limit !== null && payment.value > ledgerFils(limit);
  return { status: "proposed", flagged: cash, limitKnown: limit !== null,
    blocksInputTax: cash && above,
    unverified: flagsOf(cash && limit === null ? ["CASH_LIMIT_NOT_FOUND"]
      : []) };
}
