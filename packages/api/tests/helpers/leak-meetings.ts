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
};

/** The seeded meeting's organiser and participant only. */
export function meetingVisible(role: string): boolean {
  return role === "manager" || role === "employee";
}
