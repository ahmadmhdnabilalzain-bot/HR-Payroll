import { describe, expect, it } from "vitest";
import {
  API_KEY_SCOPES,
  MEETING_ROUTES,
  ROUTE_GROUPS,
  ROUTES,
} from "../src/index";

/** Every Plan 14 route id, in task order (each task appends). */
const MEETING_ROUTE_IDS = [
  "getMeetingSettings", "putMeetingSettings", "getMeetingCompliance",
  "listMeetings", "createMeeting", "getMeeting", "updateMeeting",
  "cancelMeeting", "getMeetingInvite",
  "joinMeeting", "getMeetingRoom", "admitParticipant", "denyParticipant",
  "removeParticipant", "muteParticipant", "muteAll", "lockMeeting",
  "endMeeting", "leaveMeeting", "mediaWebhook",
  "getMyConsent", "putMyConsent", "startRecording", "stopRecording",
  "listRecordings", "downloadRecording",
  "requestTranscript", "getTranscript", "putSpeakerMap",
  "requestSummary", "getSummary",
];

/** Public meeting routes (signed by the provider). */
const PUBLIC = new Set(["mediaWebhook"]);

describe("MEETING_ROUTES", () => {
  it("holds exactly the meeting ids in task order", () => {
    expect(MEETING_ROUTES.map((r) => r.id)).toEqual(MEETING_ROUTE_IDS);
  });
  it("is a route group and every entry is in ROUTES once", () => {
    expect(ROUTE_GROUPS).toContain(MEETING_ROUTES);
    for (const r of MEETING_ROUTES) {
      expect(ROUTES.filter((x) => x === r).length, r.id).toBe(1);
    }
  });
  it("every route but the media webhook is a tenant route", () => {
    for (const r of MEETING_ROUTES) {
      expect(r.auth, r.id).toBe(PUBLIC.has(r.id) ? "public" : "tenant");
    }
  });
  it("no (method, path) pair repeats and no route is DELETE", () => {
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(MEETING_ROUTES.filter((r) =>
      (r.method as string) === "DELETE")).toEqual([]);
  });
  it("no meeting route is callable with an API key", () => {
    for (const r of MEETING_ROUTES) {
      expect(API_KEY_SCOPES[r.id], r.id).toBeUndefined();
    }
  });
  it("settings: owner with MFA writes, owner and hr read", () => {
    const put = MEETING_ROUTES.find((r) => r.id === "putMeetingSettings");
    expect(put?.roles).toEqual(["owner"]);
    expect(put?.mfa).toBe(true);
    const get = MEETING_ROUTES.find((r) => r.id === "getMeetingSettings");
    expect(get?.roles).toEqual(["owner", "hr"]);
  });
});
