import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/**
 * A company's payroll policy (LEDGER 24av): thresholds and rounding
 * the company sets, applied to the recorded time before the engine
 * prices it. The defaults change nothing: every minute of approved
 * overtime counts as it was recorded. Versioned: a run freezes the
 * version it used.
 */
export const PayrollPolicyInput = z.object({
  /** A day's approved overtime below this many minutes is not paid. */
  overtimeMinMinutes: z.number().int().min(0).max(240),
  /** A day's overtime is rounded to a multiple of this many minutes. */
  overtimeRoundMinutes: z.number().int().min(1).max(60),
  overtimeRounding: z.enum(["down", "nearest", "up"]),
}).strict();
export type PayrollPolicyInput = z.infer<typeof PayrollPolicyInput>;

export const PayrollPolicy = PayrollPolicyInput.extend({
  /** 0: no policy was ever set, so these are the defaults. */
  version: z.number().int().min(0),
  setBy: Id.nullable(),
  setAt: Timestamp.nullable(),
});
export type PayrollPolicy = z.infer<typeof PayrollPolicy>;

export const DEFAULT_PAYROLL_POLICY: PayrollPolicyInput = {
  overtimeMinMinutes: 0, overtimeRoundMinutes: 1,
  overtimeRounding: "nearest",
};
