/**
 * Mobile-code sign-in (one-time code step). Each code is a status for
 * the error body; none of them says whether an account exists.
 * SMS_SIGNIN_OFF: the company switch is off, or no single company is
 * found for the person (the same answer either way).
 * SMS_SIGNIN_NO_PHONE: the switch is on, but no sign-in phone is stored.
 */
export const SMS_CODE_ERROR_STATUS = {
  SMS_CODE_WRONG: 400,
  SMS_CODE_EXPIRED: 410,
  SMS_CODE_LOCKED: 423,
  SMS_CODE_RESEND_SOON: 429,
  SMS_SIGNIN_OFF: 403,
  SMS_SIGNIN_NO_PHONE: 422,
} as const;
