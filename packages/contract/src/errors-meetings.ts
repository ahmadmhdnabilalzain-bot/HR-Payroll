/**
 * Plan 14 (meetings). `detail` never names a person: consent errors
 * carry a count only.
 */
export const MEETING_ERROR_STATUS = {
  MEETINGS_LAUNCH_BLOCKED: 409,
  MEETINGS_DISABLED: 409,
  RETENTION_REQUIRED: 409,
  SETTING_DEPENDENCY: 409,
  MEETING_PROVIDER_NOT_CONFIGURED: 409,
  MEDIA_WEBHOOK_INVALID: 401,
} as const;
