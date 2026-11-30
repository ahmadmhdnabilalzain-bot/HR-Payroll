import { z } from "zod";
import { Id, IsoDate, Timestamp } from "./primitives";

/**
 * Removal on request (LEDGER 24dc, 24dn). A client policy setting,
 * `retention.removalOnRequest`, OFF unless the client turned it on:
 * while it is off a request is refused. A request names a person by id
 * and a reason from a fixed list, never free text. HR (or the owner)
 * signs it off or declines it; a sign off carries the engine's report
 * of what removal changes, kept, or removes, as codes and counts.
 */
export const PrivacyRemovalReason = z.enum(["left-company",
  "consent-withdrawn", "no-longer-needed", "other"]);

export const PrivacyRemovalSettings = z.object({
  removalOnRequest: z.boolean(),
});

export const PrivacyRemovalCreate = z.strictObject({
  employeeId: Id,
  reason: PrivacyRemovalReason,
});
export type PrivacyRemovalCreate = z.infer<typeof PrivacyRemovalCreate>;

export const PrivacyRemovalDecide = z.strictObject({
  verdict: z.enum(["sign", "decline"]),
});
export type PrivacyRemovalDecide = z.infer<typeof PrivacyRemovalDecide>;

export const PrivacyRemovalLine = z.object({
  /** A field or record group: "email", "pay", "audit"... */
  what: z.string().regex(/^[a-zA-Z]{1,20}$/),
  handling: z.enum(["anonymise", "keep", "remove"]),
  why: z.enum(["personal", "photo", "sensitive", "free-text",
    "pay-retention", "legal-retention", "past-retention", "audit-kept",
    "link"]),
  count: z.number().int().min(0),
  until: IsoDate.optional(),
});

export const PrivacyRemovalReport = z.object({
  /** "Former employee 0042": a pseudonym from the staff number. */
  pseudonym: z.string().regex(/^Former employee \d{4}$/),
  retainFrom: IsoDate,
  payUntil: IsoDate,
  legalUntil: IsoDate,
  lines: z.array(PrivacyRemovalLine),
});

export const PrivacyRemovalRequest = z.object({
  id: Id,
  employeeId: Id,
  reason: PrivacyRemovalReason,
  status: z.enum(["open", "signed", "declined"]),
  raisedBy: Id,
  raisedAt: Timestamp,
  decidedBy: Id.nullable(),
  decidedAt: Timestamp.nullable(),
  /** Present once signed off. */
  report: PrivacyRemovalReport.nullable(),
});

export const PrivacyRemovalList = z.object({
  items: z.array(PrivacyRemovalRequest),
});
