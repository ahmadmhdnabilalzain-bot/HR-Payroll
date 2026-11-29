import { z } from "zod";

/**
 * LedgerMoney on the wire (spec 3.3): AED with two decimals, signed,
 * at most 17 whole digits and no leading zero, within plus or minus
 * 2^63 - 1 fils. It sits beside `Money` (non-negative, at most
 * 999,999,999.99, still the type for pay and claims) and replaces
 * nothing. `-0.00` is refused: zero has one spelling, so the string
 * round trip is exact and the text can be hashed.
 *
 * The arithmetic lives in the engine (`ledgerAdd`, `ledgerMulDiv`,
 * `ledgerSplit`, ...). The contract holds zod only, so the bound is
 * written here too; an api test pins the two constants equal.
 */
export const LEDGER_MONEY_MAX_FILS = 9_223_372_036_854_775_807n;
export const LEDGER_MONEY_MIN_FILS = -LEDGER_MONEY_MAX_FILS;

const WIRE = /^(-?)(0|[1-9]\d{0,16})\.(\d{2})$/;

/** The fils a wire string stands for, or null when it is not one. */
export function ledgerMoneyFils(text: string): bigint | null {
  const m = WIRE.exec(text);
  if (m === null) return null;
  const magnitude = BigInt(m[2]!) * 100n + BigInt(m[3]!);
  if (m[1] === "-" && magnitude === 0n) return null;
  const fils = m[1] === "-" ? -magnitude : magnitude;
  return fils > LEDGER_MONEY_MAX_FILS || fils < LEDGER_MONEY_MIN_FILS
    ? null : fils;
}

export const LedgerMoney = z.string().refine(
  (v) => ledgerMoneyFils(v) !== null,
  { message: "not a ledger amount (signed, two decimals, 64-bit)" });
export type LedgerMoney = z.infer<typeof LedgerMoney>;
