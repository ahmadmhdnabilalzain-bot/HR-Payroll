import { z } from "zod";

/**
 * UAE Pass sign-in, demo connector only. No real UAE Pass service is
 * contacted: the identity provider is an in-process double (api
 * security/uaepass-demo.ts). Emirates IDs are fictional in the demo.
 */

/** 784, then a four-digit year, seven digits and a check digit. */
const DASHED = /^784-\d{4}-\d{7}-\d$/;
const PLAIN = /^784\d{12}$/;

/**
 * The 15 digits of an Emirates ID, from the dashed form
 * (784-YYYY-NNNNNNN-C) or the plain digits; null for anything else.
 */
export function emiratesIdDigits(input: string): string | null {
  const text = input.trim();
  if (DASHED.test(text)) return text.replace(/-/g, "");
  if (PLAIN.test(text)) return text;
  return null;
}

/** Only the last digit shown: "784-****-*******-1"; null if invalid. */
export function maskEmiratesId(input: string): string | null {
  const digits = emiratesIdDigits(input);
  if (digits === null) return null;
  return `784-****-*******-${digits.slice(-1)}`;
}

/** The demo switch. Off until someone turns it on in Setup. */
export const UaePassSettings = z.object({
  enabled: z.boolean().default(false),
});
export type UaePassSettings = z.infer<typeof UaePassSettings>;

const EmiratesIdText = z.string().max(40).refine(
  (s) => emiratesIdDigits(s) !== null,
  { message: "an Emirates ID is 15 digits, or 784-YYYY-NNNNNNN-C" });

export const UaePassLinkRequest = z.object({
  emiratesId: EmiratesIdText,
});
export type UaePassLinkRequest = z.infer<typeof UaePassLinkRequest>;

export const UaePassLinkResponse = z.object({
  linked: z.boolean(),
  maskedEmiratesId: z.string().regex(/^784-\*{4}-\*{7}-\d$/),
});
export type UaePassLinkResponse = z.infer<typeof UaePassLinkResponse>;

/** Error code names for the UAE Pass demo (refusals, never secrets). */
export const UAEPASS_ERROR_CODES = [
  "UAEPASS_DISABLED",
  "UAEPASS_NOT_LINKED",
  "UAEPASS_ALREADY_LINKED",
  "UAEPASS_ID_IN_USE",
  "UAEPASS_ID_INVALID",
] as const;
export const UaePassErrorCode = z.enum(UAEPASS_ERROR_CODES);
export type UaePassErrorCode = z.infer<typeof UaePassErrorCode>;
