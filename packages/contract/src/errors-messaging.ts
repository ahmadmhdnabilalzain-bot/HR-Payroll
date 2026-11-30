/**
 * Messaging channel and removal on request (24cw, 24dc, 24dn), merged
 * into ERROR_STATUS. MESSAGING_PHONE_INVALID: the number is not one the
 * demo channel takes (the answer never repeats it).
 * MESSAGING_NO_EMPLOYEE: the caller has no employee record to opt in.
 * MESSAGING_NOT_OPTED_IN: the person has not opted in on their phone.
 * MESSAGING_KIND_OFF: the company has that notice kind switched off.
 * MESSAGING_PARAMS: the send lacks a month or dates its kind needs.
 * MESSAGING_SETTINGS_CHANGED: the setting moved on since it was read.
 * PRIVACY_REMOVAL_OFF: the client's policy has removal on request off.
 * PRIVACY_REMOVAL_DECIDED: the request already has a decision.
 */
export const MESSAGING_PRIVACY_ERROR_STATUS = {
  MESSAGING_PHONE_INVALID: 422,
  MESSAGING_NO_EMPLOYEE: 422,
  MESSAGING_NOT_OPTED_IN: 409,
  MESSAGING_KIND_OFF: 409,
  MESSAGING_PARAMS: 422,
  MESSAGING_SETTINGS_CHANGED: 409,
  PRIVACY_REMOVAL_OFF: 403,
  PRIVACY_REMOVAL_DECIDED: 409,
} as const;
