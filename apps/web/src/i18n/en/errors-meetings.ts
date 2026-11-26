/** Messages for Plan 14's error codes (meetings). */
export const meetingErrors = {
  MEETINGS_LAUNCH_BLOCKED: "Meetings are not available yet. They stay " +
    "off until the telecom rules for in-app calls are checked.",
  MEETINGS_DISABLED: "Meetings are switched off for this company.",
  RETENTION_REQUIRED: "Choose how many days to keep recordings and " +
    "transcripts first.",
  SETTING_DEPENDENCY: "Switch on the setting this one depends on first.",
  MEETING_PROVIDER_NOT_CONFIGURED: "The service this needs is not set " +
    "up yet.",
  MEDIA_WEBHOOK_INVALID: "The meeting service message could not be " +
    "verified.",
  PARTICIPANT_NOT_MEMBER: "Only members of this company can be invited.",
  MEETING_NOT_EDITABLE: "This meeting can no longer be changed.",
  MEETING_IN_PAST: "Choose a start time that is not in the past.",
};
