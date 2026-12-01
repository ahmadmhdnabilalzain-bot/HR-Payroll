import { z } from "zod";

/** Six digits, leading zeros kept (000123 is a code). */
export const SMS_CODE_PATTERN = /^\d{6}$/;

/** Ask for a code: by user id, or by the email on the account. */
export const SmsCodeSendRequest = z.union([
  z.object({ userId: z.string().min(1).max(64) }).strict(),
  z.object({ email: z.string().min(3).max(320) }).strict(),
]);
export type SmsCodeSendRequest = z.infer<typeof SmsCodeSendRequest>;

/**
 * The same shape for a sent code and for every refusal: the handle, and the
 * two clocks. No number, no masked number, nothing that says who was found.
 */
export const SmsCodeSendResponse = z.object({
  challengeId: z.string().min(1),
  resendAfterSeconds: z.number().int().min(0),
  expiresInSeconds: z.number().int().min(0),
});
export type SmsCodeSendResponse = z.infer<typeof SmsCodeSendResponse>;

export const SmsCodeVerifyRequest = z.object({
  challengeId: z.string().min(1),
  code: z.string().regex(SMS_CODE_PATTERN),
}).strict();
export type SmsCodeVerifyRequest = z.infer<typeof SmsCodeVerifyRequest>;

export const SmsCodeVerifyResponse = z.object({
  ok: z.boolean(),
  attemptsLeft: z.number().int().min(0).max(5),
});
export type SmsCodeVerifyResponse = z.infer<typeof SmsCodeVerifyResponse>;

/** The company switch. Off unless a company turns it on. */
export const SmsSignInSettings = z.object({
  enabled: z.boolean().default(false),
});
export type SmsSignInSettings = z.infer<typeof SmsSignInSettings>;
