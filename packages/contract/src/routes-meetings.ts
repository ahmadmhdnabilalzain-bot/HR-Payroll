import {
  MeetingCompliance,
  MeetingSettings,
  MeetingSettingsUpdate,
} from "./meeting-settings";
import {
  Meeting,
  MeetingCreate,
  MeetingList,
  MeetingQuery,
  MeetingUpdate,
} from "./meetings";
import { IcsText } from "./calendar";
import { IdParams } from "./primitives";
import {
  ALL_ROLES,
  OWNER,
  PAYROLL,
  ten,
  type RouteDef,
} from "./route-def";

const one = { params: IdParams };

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
 * Task 2: scheduling and the participant's own invite. Every role may
 * take part; what each sees is decided by participation, not role.
 */
const SCHEDULE: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listMeetings", method: "GET",
    path: "/v1/meetings", query: MeetingQuery, response: MeetingList }),
  ten(ALL_ROLES, { id: "createMeeting", method: "POST",
    path: "/v1/meetings", body: MeetingCreate, response: Meeting,
    status: 201 }),
  ten(ALL_ROLES, { id: "getMeeting", method: "GET",
    path: "/v1/meetings/{id}", ...one, response: Meeting }),
  ten(ALL_ROLES, { id: "updateMeeting", method: "PATCH",
    path: "/v1/meetings/{id}", ...one, body: MeetingUpdate,
    response: Meeting }),
  ten(ALL_ROLES, { id: "cancelMeeting", method: "POST",
    path: "/v1/meetings/{id}/cancel", ...one, response: Meeting }),
  ten(ALL_ROLES, { id: "getMeetingInvite", method: "GET",
    path: "/v1/meetings/{id}/invite.ics", ...one, response: IcsText,
    contentType: "text/calendar" }),
];

/**
 * Plan 14: in-app meetings. No route is callable with an API key (none
 * is in API_KEY_SCOPES) and none is DELETE.
 */
export const MEETING_ROUTES: readonly RouteDef[] = [
  ...SETTINGS,
  ...SCHEDULE,
];
