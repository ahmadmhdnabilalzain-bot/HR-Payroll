import { MEETING_LIMITS } from "@payroll/contract";
import type { MediaGrant, MeetingRole } from "./ports";

/**
 * Pure (Ruling 8). Tokens live at most `tokenTtlSeconds` and never
 * past the meeting end plus the close grace; only hosts and co-hosts
 * may administer the room.
 */
const GRACE_MS = MEETING_LIMITS.closeGraceMinutes * 60_000;
const OPENS_MS = MEETING_LIMITS.joinOpensMinutesBefore * 60_000;

export function joinWindow(startsAtMs: number, endsAtMs: number)
  : { opensMs: number; closesMs: number } {
  return { opensMs: startsAtMs - OPENS_MS, closesMs: endsAtMs + GRACE_MS };
}

export function grantFor(a: { room: string; userId: string;
  displayName: string; role: MeetingRole; nowMs: number;
  meetingEndMs: number }): MediaGrant {
  const left = Math.floor((a.meetingEndMs + GRACE_MS - a.nowMs) / 1000);
  const ttlSeconds = Math.max(1, Math.min(MEETING_LIMITS.tokenTtlSeconds,
    left));
  return { room: a.room, identity: a.userId, displayName: a.displayName,
    role: a.role, canPublish: true, canSubscribe: true,
    roomAdmin: a.role !== "participant", ttlSeconds };
}
