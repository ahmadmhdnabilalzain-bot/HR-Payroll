import { z } from "zod";
import { Id, IsoDate, Timestamp } from "./primitives";

/**
 * Expense claims in the API ledger (LEDGER 24bn): the company's account
 * for each group of expense categories, and where each claim stands in
 * the books. A finance grant on the named entity decides who may read
 * or change (`manage-coa` to change a group's account).
 */
export const ExpenseGroupCode = z.string().regex(/^[a-z][a-z0-9-]{0,31}$/);

/** A four digit account code of the entity's chart. */
export const ExpenseAccountCode = z.string().regex(/^[0-9]{4}$/);

export const ExpenseGroupCategory = z.object({
  code: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/),
  name: z.string(),
  nameAr: z.string(),
  /** The account the map starts this category on. */
  defaultAccount: ExpenseAccountCode,
  /** The account a claim of this category posts to now. */
  account: ExpenseAccountCode,
});

export const ExpenseGroupRead = z.object({
  code: ExpenseGroupCode,
  name: z.string(),
  nameAr: z.string(),
  /** The company's account for the group, or null: each category keeps
   * the account the map starts it on. */
  account: ExpenseAccountCode.nullable(),
  setBy: Id.nullable(),
  setAt: Timestamp.nullable(),
  categories: z.array(ExpenseGroupCategory),
});
export const ExpenseGroupList = z.object({
  items: z.array(ExpenseGroupRead) });

export const ExpenseGroupParams = z.object({ group: ExpenseGroupCode });

/** `account: null` puts the group back on the map's own accounts. */
export const ExpenseGroupAccountSet = z.object({
  entityId: Id,
  account: ExpenseAccountCode.nullable(),
});

export const ClaimLedgerQuery = z.object({
  entityId: Id,
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const CLAIM_LEDGER_STATES = ["queued", "posted", "voided", "repaid",
  "closed"] as const;

export const ClaimLedgerRow = z.object({
  claimId: Id,
  state: z.enum(CLAIM_LEDGER_STATES),
  entryDate: IsoDate,
  journalId: Id.nullable(),
  fileId: z.string().nullable(),
  repaidOn: IsoDate.nullable(),
  matchedLine: z.string().nullable(),
  matchedOn: IsoDate.nullable(),
});
export const ClaimLedgerList = z.object({ items: z.array(ClaimLedgerRow) });

export type ExpenseGroupAccountSet = z.infer<typeof ExpenseGroupAccountSet>;
export type ClaimLedgerQuery = z.infer<typeof ClaimLedgerQuery>;
export type ExpenseGroupRead = z.infer<typeof ExpenseGroupRead>;
