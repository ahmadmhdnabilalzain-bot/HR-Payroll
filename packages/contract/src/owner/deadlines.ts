import { z } from "zod";
import { Id, IsoDate, Money, Period, Timestamp } from "../primitives";
import { TraceLine } from "../trace";

/** Plan 11 Task 5: the rule-dated deadline calendar (F3). */
export const DeadlineKind = z.enum(["wps-salary", "gpssa-contribution",
  "emiratisation-checkpoint"]);
export type DeadlineKind = z.infer<typeof DeadlineKind>;

export const DeadlineStatus = z.enum(["upcoming", "due-soon", "done",
  "done-late", "overdue", "info"]);
export type DeadlineStatus = z.infer<typeof DeadlineStatus>;

/** "Late" means no payment was recorded by the due date (Ruling 12). */
export const OVERDUE_LABEL = "No payment recorded by the due date";

export const Deadline = z.object({
  id: z.string().regex(/^[a-z-]+:\d{4}-\d{2}(-\d{2})?$/),
  kind: DeadlineKind,
  period: Period.nullable(),
  dueDate: IsoDate,
  alertFrom: IsoDate.nullable(),
  status: DeadlineStatus,
  statusLabel: z.string(),
  doneOn: IsoDate.nullable(),
  rule: TraceLine,
  productDefaults: z.array(z.string()),
});
export type Deadline = z.infer<typeof Deadline>;
export const DeadlineList = z.object({ items: z.array(Deadline) });

export const DeadlineQuery = z.object({ from: IsoDate, to: IsoDate });

export const FilingKind = z.enum(["wps-salary", "gpssa"]);
export type FilingKind = z.infer<typeof FilingKind>;

export const FilingPut = z.object({
  doneOn: IsoDate,
  amountDue: Money.optional(),
});
export type FilingPut = z.infer<typeof FilingPut>;

export const Filing = z.object({
  kind: FilingKind,
  period: Period,
  doneOn: IsoDate,
  amountDue: Money.nullable(),
  recordedBy: Id,
  recordedAt: Timestamp,
});
export type Filing = z.infer<typeof Filing>;
export const FilingList = z.object({ items: z.array(Filing) });

export const FilingQuery = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
});
export const FilingParams = z.object({
  kind: FilingKind,
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});
