import { EngineError } from "../errors";
import { fils, type Fils } from "../money";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";

/**
 * What is still owed to a person who left without being paid in full
 * (LEDGER 24da row 27): the settlement worked out for them, less what
 * was recorded as paid. It is a second payment, so it is never a
 * payroll (24ba): the screens pay it in a resettlement run of its own,
 * labelled "Not a payroll". A balance below zero is money paid over
 * the settlement; how it is recovered is not worked out here.
 */
export type BalanceState = "due" | "settled" | "overpaid";

export interface BalanceDue {
  due: Fils;
  paid: Fils;
  balance: Fils;
  state: BalanceState;
}

export function balanceDue(due: Fils, payments: readonly Fils[])
  : Traced<BalanceDue> {
  if (due < 0n) {
    throw new EngineError("INVALID_AMOUNT",
      "the settlement due cannot be below zero", { value: String(due) });
  }
  for (const p of payments) {
    if (p <= 0n) {
      throw new EngineError("INVALID_AMOUNT",
        "a payment recorded must be above zero", { value: String(p) });
    }
  }
  const paid = fils(payments.reduce((n, p) => n + p, 0n));
  const balance = fils(due - paid);
  const state: BalanceState = balance > 0n ? "due"
    : balance === 0n ? "settled" : "overpaid";
  const t = new TraceBuilder();
  t.add({ id: "resettle.paid", label: "Recorded as paid so far",
    formula: "sum of the payments recorded",
    inputs: { payments: payments.map(String).join(" + ") || "none" },
    result: String(paid), rules: [] });
  t.add({ id: "resettle.balance", label: "Balance due",
    formula: "settlement due - paid so far",
    inputs: { due: String(due), paid: String(paid) },
    result: String(balance), rules: [] });
  return { value: { due, paid, balance, state }, trace: t.lines() };
}
