import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/**
 * An account correction on an approved pay run (LEDGER 24ac). The
 * run, its snapshot and its approval are never changed: the correction
 * is its own record, asked for by one person and signed off by another.
 * It carries ids and counts only, never an account.
 */
export const AccountCorrectionStatus =
  z.enum(["requested", "signed-off", "declined"]);

export const AccountCorrection = z.object({
  id: Id,
  payRunId: Id,
  status: AccountCorrectionStatus,
  requestedBy: Id,
  requestedAt: Timestamp,
  decidedBy: Id.nullable(),
  decidedAt: Timestamp.nullable(),
  /** The payees whose approved detail this replaces. */
  employeeIds: z.array(Id),
  /** Payees still without a usable account once it is signed off. */
  stillBlockedCount: z.number().int().min(0),
});
export type AccountCorrection = z.infer<typeof AccountCorrection>;

export const AccountCorrectionList = z.object({
  items: z.array(AccountCorrection),
});
export type AccountCorrectionList = z.infer<typeof AccountCorrectionList>;
