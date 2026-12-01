import { z } from "zod";

/** RFC 9562 uuid (version and variant bits checked). */
export const Id = z.uuid();
/** A real calendar date, `YYYY-MM-DD`. */
export const IsoDate = z.iso.date();
/** ISO 8601 UTC timestamp ending in `Z`. */
export const Timestamp = z.iso.datetime();
/** AED on the wire: two decimals, never negative, never a float. */
export const Money = z.string().regex(/^\d{1,9}\.\d{2}$/);
/** The largest amount `Money` carries, in fils (999,999,999.99 AED). */
export const MONEY_MAX_FILS = 99_999_999_999n;
/** Labour person id (WPS), 14 digits zero-padded. */
export const PersonId = z.string().regex(/^\d{14}$/);
/** Bank routing code (WPS), 9 digits. */
export const RoutingCode = z.string().regex(/^\d{9}$/);
export const Iban = z.string().regex(/^AE\d{21}$/);

/**
 * ISO 13616 mod 97: move the first four characters to the end, read
 * letters as 10 to 35 and require the remainder 1. Uppercase only. The
 * same rule as the salary-file validator (packages/wps); a test pins
 * that the two agree.
 */
export function ibanChecksumOk(iban: string): boolean {
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{1,30}$/.test(iban)) return false;
  let rem = 0;
  for (const ch of iban.slice(4) + iban.slice(0, 4)) {
    const code = ch.charCodeAt(0);
    const n = code >= 65 ? code - 55 : code - 48;
    rem = n >= 10 ? (rem * 100 + n) % 97 : (rem * 10 + n) % 97;
  }
  return rem === 1;
}

/**
 * An IBAN as it is typed in: the shape and the check digits. Requests
 * use this; a response keeps `Iban`, so a value stored before the
 * check existed can still be read back.
 */
export const IbanEntry = Iban.refine(ibanChecksumOk,
  { message: "IBAN check digits are wrong (mod 97)" });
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
 * exported (file names, notes, descriptions, reader suggestions).
 */
export const SAFE_TEXT = new RegExp("^[^\\u0000-\\u001f\\u007f-\\u009f" +
  "\\u202a-\\u202e\\u2066-\\u2069]*$");

/** Trimmed free text of `min` to `max` characters, SAFE_TEXT only. */
export function text(min: number, max: number) {
  return z.string().trim().min(min).max(max).regex(SAFE_TEXT);
}

/** Every list response: `{ items }`, so fields can be added later. */
export function listOf<T extends z.ZodType>(item: T) {
  return z.object({ items: z.array(item) });
}

/**
 * A list that never hides rows: `truncated` is true when more exist
 * past this page, and `next` is then the `after` for the next call
 * (null on the last page). A caller that ignores both still knows it
 * did not see everything.
 */
export function pageOf<T extends z.ZodType>(item: T) {
  return z.object({ items: z.array(item), truncated: z.boolean(),
    next: z.string().nullable() });
}

export const IdParams = z.object({ id: Id });
export const Health = z.object({ status: z.literal("ok") });
/** Body of a 204 response (there is none). */
export const NoContent = z.null();

export type Money = z.infer<typeof Money>;
export type Period = z.infer<typeof Period>;
