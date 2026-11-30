import { z } from "zod";
import { Id, Money, Timestamp } from "./primitives";

/**
 * A company's payroll policy (LEDGER 24av, 24bo): thresholds and
 * rounding the company sets, applied to the recorded time before the
 * engine prices it, and the rules for what happens around a run. The
 * defaults change nothing in the arithmetic: every minute of approved
 * overtime counts as it was recorded. Versioned: a run freezes the
 * version it used.
 */
const NoAccountPolicy = z.enum(["hold", "manual", "pay-next-month"]);
const AccountsPolicy = z.enum(["uae", "any"]);

export const PayrollPolicyInput = z.object({
  /** A day's approved overtime below this many minutes is not paid. */
  overtimeMinMinutes: z.number().int().min(0).max(240),
  /** A day's overtime is rounded to a multiple of this many minutes. */
  overtimeRoundMinutes: z.number().int().min(1).max(60),
  overtimeRounding: z.enum(["down", "nearest", "up"]),
  /**
   * A person with no payment account (24bj 2): `hold` keeps the pay out
   * of the file and stops the file until it is resolved; `manual` and
   * `pay-next-month` leave it out by design, and the file then needs a
   * second person. Absent on a write: the earlier value stands.
   */
  noAccountPolicy: NoAccountPolicy.optional(),
  /**
   * Day of the next month up to which an entry still goes into the
   * month's payroll when it is not closed (24bj 1); null: no day set.
   */
  cutoffDay: z.number().int().min(1).max(28).nullable().optional(),
  /** The most one typed one-off may be; null: no cap set. */
  oneOffCap: Money.nullable().optional(),
  /** Days of pay one unjustified absence day costs (24bj 8). */
  unjustifiedDeductionDays: z.number().int().min(1).max(5).optional(),
  /** `uae`: payment accounts must be UAE accounts (country code AE). */
  accountsPolicy: AccountsPolicy.optional(),
}).strict();
export type PayrollPolicyInput = z.infer<typeof PayrollPolicyInput>;

export const PayrollPolicy = z.object({
  overtimeMinMinutes: z.number().int().min(0).max(240),
  overtimeRoundMinutes: z.number().int().min(1).max(60),
  overtimeRounding: z.enum(["down", "nearest", "up"]),
  noAccountPolicy: NoAccountPolicy,
  cutoffDay: z.number().int().min(1).max(28).nullable(),
  oneOffCap: Money.nullable(),
  unjustifiedDeductionDays: z.number().int().min(1).max(5),
  accountsPolicy: AccountsPolicy,
  /** 0: no policy was ever set, so these are the defaults. */
  version: z.number().int().min(0),
  setBy: Id.nullable(),
  setAt: Timestamp.nullable(),
});
export type PayrollPolicy = z.infer<typeof PayrollPolicy>;

/** Every setting, as the defaults state it. */
export type PolicyValues = Omit<PayrollPolicy, "version" | "setBy" |
  "setAt">;

export const DEFAULT_PAYROLL_POLICY: PolicyValues = {
  overtimeMinMinutes: 0, overtimeRoundMinutes: 1,
  overtimeRounding: "nearest", noAccountPolicy: "hold", cutoffDay: null,
  oneOffCap: null, unjustifiedDeductionDays: 1, accountsPolicy: "uae",
};
