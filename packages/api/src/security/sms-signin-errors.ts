/**
 * Refusals that only the mobile-code sign-in service raises. The shared
 * SMS_CODE_* codes live in the contract; this one stays here because it
 * is about the company switch, not about a code.
 */
export const SMS_SIGNIN_ERRORS = {
  SMS_SIGNIN_OFF: "SMS_SIGNIN_OFF",
} as const;

export type SmsSignInError =
  (typeof SMS_SIGNIN_ERRORS)[keyof typeof SMS_SIGNIN_ERRORS];
