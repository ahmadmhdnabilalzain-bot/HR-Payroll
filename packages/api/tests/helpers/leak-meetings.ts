/**
 * Plan 14 fixtures for the leak test. `meeting` routes take the seeded
 * meeting's id; only its organiser (the manager) and participant (the
 * employee) may open them. Owner and hr get 404 like anyone else
 * (Ruling 23). Each task appends its GET routes.
 */
export const MEETING_ID_KIND: Record<string, string | null> = {
  getMeetingSettings: null,
  getMeetingCompliance: null,
  listMeetings: null,
  getMeeting: "meeting",
  getMeetingInvite: "meeting",
  getMeetingRoom: "meeting",
  getMyConsent: "meeting",
  listRecordings: "meeting",
  // No recording exists here: 404 for everyone (Task 9's own leak
  // suite downloads a real one).
  downloadRecording: "meetingNoRecording",
  // The leak meeting has no transcript: 404 for everyone.
  getTranscript: "meetingNoRecording",
  getSummary: "meetingNoRecording",
};

/** `{recordingId}` for routes that take one (an unknown id is 404). */
export const NO_RECORDING = "00000000-0000-4000-8000-00000000beef";

/** The seeded meeting's organiser and participant only. */
export function meetingVisible(role: string, kind = "meeting"): boolean {
  if (kind === "meetingNoRecording") return false;
  return role === "manager" || role === "employee";
}
