import { z } from "zod";
import { LibraryCategory, LibraryVersion, MyReceipt } from "./library";
import { Id, IsoDate, listOf, Timestamp } from "./primitives";

/**
 * Plan 10 Task 8: the tracking layer over Plan 7's library: version
 * history, an acknowledgement overview with due dates (one company
 * setting counted from the Dubai publication date) and a due list.
 */
export const POLICY_ACK_NOTE = "A receipt records that a person " +
  "confirmed they received and read a version. The product makes no " +
  "claim about its legal effect.";

export const LibraryVersionHistoryItem = LibraryVersion.extend({
  current: z.boolean(),
  myReceipt: MyReceipt.nullable(),
  /** Receipts recorded on this version: owner and hr only. */
  counts: z.object({ acknowledged: z.number().int(),
    viewed: z.number().int() }).nullable(),
});
export const LibraryVersionHistory = listOf(LibraryVersionHistoryItem);

export const PolicyAckDocument = z.object({
  documentId: Id,
  title: z.string(),
  category: LibraryCategory,
  versionId: Id,
  version: z.number().int(),
  publishedAt: Timestamp,
  dueDate: IsoDate,
  counts: z.object({ acknowledged: z.number().int(),
    viewed: z.number().int(), pending: z.number().int() }),
  overdue: z.number().int(),
  byDepartment: z.array(z.object({ departmentId: Id.nullable(),
    name: z.string(), acknowledged: z.number().int(),
    outstanding: z.number().int() })),
});

export const PolicyAckOverview = z.object({
  asOf: IsoDate,
  dueDays: z.number().int(),
  documents: z.array(PolicyAckDocument),
  note: z.literal(POLICY_ACK_NOTE),
});
export type PolicyAckOverview = z.infer<typeof PolicyAckOverview>;

export const PolicyAckQuery = z.object({ departmentId: Id.optional() });

export const AckDueItem = z.object({
  documentId: Id,
  title: z.string(),
  versionId: Id,
  version: z.number().int(),
  publishedAt: Timestamp,
  dueDate: IsoDate,
  overdue: z.boolean(),
});
export type AckDueItem = z.infer<typeof AckDueItem>;
export const AckDueList = listOf(AckDueItem);
