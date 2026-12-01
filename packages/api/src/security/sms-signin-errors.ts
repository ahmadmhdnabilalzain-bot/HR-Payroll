/**
 * Refusals that only the mobile-code sign-in service raises. The shared
 * SMS_CODE_* codes live in the contract; these two live there too (see
 * errors-sms-code.ts) and are listed here for the service.
 */
export const SMS_SIGNIN_ERRORS = {
  SMS_SIGNIN_OFF: "SMS_SIGNIN_OFF",
  SMS_SIGNIN_NO_PHONE: "SMS_SIGNIN_NO_PHONE",
} as const;

export type SmsSignInError =
  (typeof SMS_SIGNIN_ERRORS)[keyof typeof SMS_SIGNIN_ERRORS];
