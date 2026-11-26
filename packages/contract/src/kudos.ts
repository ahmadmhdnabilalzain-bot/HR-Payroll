import { z } from "zod";
import { PersonRef } from "./org";
import { Id, text, Timestamp } from "./primitives";

/** Plan 10 Task 8: the kudos feed. No points, money or reactions. */
export const KudosCreate = z.object({
  recipientEmployeeIds: z.array(Id).min(1).max(10)
    .refine((v) => new Set(v).size === v.length,
      { message: "recipients must be unique" }),
  message: text(1, 500),
  value: text(1, 40).optional(),
});
export type KudosCreate = z.infer<typeof KudosCreate>;

export const Kudos = z.object({
  id: Id,
  author: z.object({ userId: Id, name: z.string(),
    employeeId: Id.nullable() }),
  recipients: z.array(PersonRef),
  message: z.string(),
  value: z.string().nullable(),
  createdAt: Timestamp,
  status: z.enum(["visible", "hidden"]),
  /** Owner and hr only; null for everyone else. */
  hiddenReason: z.string().nullable(),
});
export type Kudos = z.infer<typeof Kudos>;

export const KudosQuery = z.object({
  recipientEmployeeId: Id.optional(),
  cursor: z.string().regex(/^[0-9TZ:.-]+\|[0-9a-f-]{36}$/).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const KudosFeed = z.object({
  items: z.array(Kudos),
  nextCursor: z.string().nullable(),
});

export const KudosHide = z.object({ reason: text(3, 500) });
export type KudosHide = z.infer<typeof KudosHide>;
