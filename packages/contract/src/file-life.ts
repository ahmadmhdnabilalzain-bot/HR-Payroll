import { z } from "zod";
import { Id, Money, Timestamp } from "./primitives";

/**
 * The pay file's life on the server (spec section 10.1, LEDGER 24bf).
 * One file per run goes through: issued, submitted (the send of
 * `payment.ts`), per-person paid or returned lines, reconciled (the
 * statement match, signed off) and closed by a person who did not
 * issue it. There is no recall after issue. No name, account number or
 * secret is carried: a line is its place in the file and its amount.
 */
export const FileLifeState = z.enum(["not-issued", "issued", "submitted",
  "paid", "returned", "reconciled", "closed"]);
export type FileLifeState = z.infer<typeof FileLifeState>;

export const FileLifeLineState = z.enum(["paid", "returned"]);

export const FileLifeLine = z.object({
  /** The employee record's place in the file, from 1. */
  line: z.number().int().min(1),
  amount: Money,
  state: FileLifeLineState,
  /** Why it came back, as the institution said it (returned only). */
  reason: z.string().max(200),
}).strict();
export type FileLifeLine = z.infer<typeof FileLifeLine>;

const Who = { by: Id, at: Timestamp };

export const FileLife = z.object({
  payRunId: Id,
  /** The run's current file, or null when none exists yet. */
  fileId: Id.nullable(),
  fileName: z.string().nullable(),
  total: Money.nullable(),
  state: FileLifeState,
  issued: z.object(Who).strict().nullable(),
  /** The send of the file (the payment channel), if it was sent. */
  submitted: z.object({ ...Who,
    channel: z.string(), reference: z.string() }).strict().nullable(),
  results: z.object({ ...Who,
    paidCount: z.number().int().min(0),
    returnedCount: z.number().int().min(0),
    paid: Money,
    returned: Money,
    lines: z.array(FileLifeLine),
  }).strict().nullable(),
  reconciled: z.object({ ...Who, statement: Money }).strict().nullable(),
  closed: z.object(Who).strict().nullable(),
  /** Returned lines whose rectification is not yet paid. */
  returnedOpen: z.number().int().min(0),
  /** Second issue attempts that were refused, oldest first. */
  refusedIssues: z.array(z.object(Who).strict()),
}).strict();
export type FileLife = z.infer<typeof FileLife>;

/** One line a person marks: unmarked lines of the file are paid. */
export const FileResultMark = z.object({
  line: z.number().int().min(1).max(99_999),
  state: FileLifeLineState,
  /** Required for a returned line. */
  reason: z.string().max(200).optional(),
}).strict();
export type FileResultMark = z.infer<typeof FileResultMark>;

/**
 * The institution's result: typed marks, or a pasted list with one row
 * each (`12, returned, account closed`). Both absent means every line
 * was paid. A row the file does not have, or a word that is neither
 * paid nor returned, refuses the whole list; nothing is guessed.
 */
export const FileResultInput = z.object({
  marks: z.array(FileResultMark).max(5000).optional(),
  list: z.string().max(200_000).optional(),
}).strict().refine((b) => b.marks === undefined || b.list === undefined,
  { message: "send marks or a list, not both" });
export type FileResultInput = z.infer<typeof FileResultInput>;

/** The statement's debit for the file, which must equal what was paid. */
export const FileReconcileInput = z.object({
  statementDebit: Money,
}).strict();
export type FileReconcileInput = z.infer<typeof FileReconcileInput>;
