import type { Hitter } from "./api-flow";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

export interface MeetingFlowUsers {
  /** Owner with an MFA session. */
  owner: string;
  /** An employee user (participant) and its user id. */
  emp: string;
  empUserId: string;
  company: string;
}

/** One happy-path call per Plan 14 route (each task appends). */
export async function meetingFlow(_ctx: Ctx, hit: Hitter,
  u: MeetingFlowUsers): Promise<void> {
  const c = u.company;
  const s = await hit("getMeetingSettings", u.owner, c);
  await hit("putMeetingSettings", u.owner, c, {}, { meetingsEnabled: true,
    recordingAllowed: true, transcriptionAllowed: true,
    summariesAllowed: true, retentionDays: 30, lobbyByDefault: true,
    expectedVersion: s.body.version });
  await hit("getMeetingCompliance", u.owner, c);
}
