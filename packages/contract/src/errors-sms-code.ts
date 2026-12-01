/**
 * Mobile-code sign-in (one-time code step). Each code is a status for
 * the error body; none of them says whether an account exists.
 */
export const SMS_CODE_ERROR_STATUS = {
  SMS_CODE_WRONG: 400,
  SMS_CODE_EXPIRED: 410,
  SMS_CODE_LOCKED: 423,
  SMS_CODE_RESEND_SOON: 429,
} as const;
