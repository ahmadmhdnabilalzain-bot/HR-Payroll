import { z } from "zod";

/** RFC 9562 uuid (version and variant bits checked). */
export const Id = z.uuid();
/**
 * A real calendar date, `YYYY-MM-DD`, year 1 or later (PostgreSQL has
 * no year 0, so "0000-01-01" would fail the write).
 */
export const IsoDate = z.iso.date().refine((d) => d >= "0001-01-01",
  "year 1 or later");
/** ISO 8601 UTC timestamp ending in `Z`. */
export const Timestamp = z.iso.datetime();
/** AED on the wire: two decimals, never negative, never a float. */
export const Money = z.string().regex(/^\d{1,9}\.\d{2}$/);
/**
 * A signed AED amount (VAT 201 boxes, adjustments, accounting
 * profit): two decimals, never "-0.00".
 */
export const SignedMoney = z.string().regex(/^-?\d{1,9}\.\d{2}$/)
  .refine((s) => s !== "-0.00", "zero is never negative");
export type SignedMoney = z.infer<typeof SignedMoney>;
/** The largest amount `Money` carries, in fils (999,999,999.99 AED). */
export const MONEY_MAX_FILS = 99_999_999_999n;
/** Labour person id (WPS), 14 digits zero-padded. */
export const PersonId = z.string().regex(/^\d{14}$/);
/** Bank routing code (WPS), 9 digits. */
export const RoutingCode = z.string().regex(/^\d{9}$/);
export const Iban = z.string().regex(/^AE\d{21}$/);
/** Employer id (WPS), 13 digits zero-padded. */
export const EmployerId = z.string().regex(/^\d{13}$/);
export const Lang = z.enum(["en", "ar"]);
export const Period = z.object({
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
});
export const Email = z.email().max(254);
export const Name = z.string().trim().min(1).max(200);

/**
 * No C0 or C1 control characters (NUL included) and no bidi embedding,
 * override or isolate characters: free text that is stored, shown or
 * exported (file names, notes, descriptions, reader suggestions), and
 * no lone UTF-16 surrogate (jsonb and text columns refuse one).
 */
export const SAFE_TEXT = new RegExp("^(?:[^\\u0000-\\u001f\\u007f-\\u009f" +
  "\\u202a-\\u202e\\u2066-\\u2069\\ud800-\\udfff]|" +
  "[\\ud800-\\udbff][\\udc00-\\udfff])*$");

/** Trimmed free text of `min` to `max` characters, SAFE_TEXT only. */
export function text(min: number, max: number) {
  return z.string().trim().min(min).max(max).regex(SAFE_TEXT);
}

/** Every list response: `{ items }`, so fields can be added later. */
export function listOf<T extends z.ZodType>(item: T) {
  return z.object({ items: z.array(item) });
}

export const IdParams = z.object({ id: Id });
export const Health = z.object({ status: z.literal("ok") });
/** Body of a 204 response (there is none). */
export const NoContent = z.null();

export type Money = z.infer<typeof Money>;
export type Period = z.infer<typeof Period>;
