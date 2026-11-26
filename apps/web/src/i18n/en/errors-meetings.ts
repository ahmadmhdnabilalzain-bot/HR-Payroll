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
  MEETING_NOT_OPEN: "This meeting is not open yet. You can join 15 " +
    "minutes before it starts.",
  MEETING_CLOSED: "This meeting has ended.",
  MEETING_LOCKED: "The host has locked this meeting.",
  PARTICIPANT_REMOVED: "You were removed from this meeting.",
  PARTICIPANT_NOT_WAITING: "This person is not waiting in the lobby.",
  CANNOT_ACT_ON_HOST: "You cannot do this to the host.",
  MEDIA_PROVIDER_FAILED: "The meeting service did not respond. Try " +
    "again.",
  RECORDING_MODE_OFF: "This meeting was set up without recording.",
  RECORDING_CONSENT_MISSING: "Not everyone in the meeting has agreed to " +
    "be recorded.",
  RECORDING_ACTIVE: "A recording is already running.",
  RECORDING_NOT_ACTIVE: "No recording is running.",
  RECORDING_NOT_STORED: "This recording is not available.",
  CONSENT_NOTICE_OUTDATED: "The recording notice has changed. Read it " +
    "again before you answer.",
  TRANSCRIPTION_CONSENT_MISSING: "Not everyone in the recording has " +
    "agreed to a transcript.",
  TRANSCRIPT_EXISTS: "This recording already has a transcript.",
  TRANSCRIPT_NOT_READY: "The transcript is not ready yet.",
  SPEAKER_NOT_PARTICIPANT: "Only people in the recording can be named " +
    "as speakers.",
  SUMMARY_CONSENT_MISSING: "Not everyone in the recording has agreed to " +
    "meeting notes.",
  SUMMARY_EXISTS: "This transcript already has notes.",
  SUMMARY_NOT_READY: "The transcript must be ready before notes can be " +
    "made.",
};
