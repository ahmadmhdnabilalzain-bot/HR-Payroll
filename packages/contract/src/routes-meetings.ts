import {
  MeetingCompliance,
  MeetingSettings,
  MeetingSettingsUpdate,
} from "./meeting-settings";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

/** Task 1: company settings and the compliance page. */
const SETTINGS: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getMeetingSettings", method: "GET",
    path: "/v1/meeting-settings", response: MeetingSettings }),
  ten(OWNER, { id: "putMeetingSettings", method: "PUT",
    path: "/v1/meeting-settings", body: MeetingSettingsUpdate,
    response: MeetingSettings, mfa: true }),
  ten(PAYROLL, { id: "getMeetingCompliance", method: "GET",
    path: "/v1/meeting-compliance", response: MeetingCompliance }),
];

/**
 * Plan 14: in-app meetings. No route is callable with an API key (none
 * is in API_KEY_SCOPES) and none is DELETE.
 */
export const MEETING_ROUTES: readonly RouteDef[] = [
  ...SETTINGS,
];
