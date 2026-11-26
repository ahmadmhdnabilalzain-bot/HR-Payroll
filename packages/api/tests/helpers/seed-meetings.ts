import { MEETING_DEFAULTS } from "@payroll/contract";
import type { Seeded } from "./seed";
import { call, type makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

export const MEETING_START = "2026-03-02T06:00:00.000Z";
export const MEETING_TITLE = "Quarterly review with Layla";

export interface MeetingOpts {
  title?: string;
  startsAt?: string;
  durationMinutes?: number;
  recordingMode?: "off" | "with-consent";
  /** Extra invitees beside the employee (user ids). */
  also?: string[];
  lobby?: boolean;
  /** Co-hosts among the invitees. */
  cohosts?: string[];
}

async function must(p: Promise<{ status: number; text: string; body: any }>,
  want: number) {
  const r = await p;
  if (r.status !== want) throw new Error(`${r.status} ${r.text}`);
  return r.body;
}

/** The owner switches meetings on (retention 30, everything allowed). */
export async function enableMeetings(ctx: Ctx, s: Seeded): Promise<void> {
  const g = await must(call(ctx.app, s.owner.token, s.companyId, "GET",
    "/v1/meeting-settings"), 200);
  if (g.meetingsEnabled) return;
  await must(call(ctx.app, s.owner.token, s.companyId, "PUT",
    "/v1/meeting-settings", { ...MEETING_DEFAULTS, meetingsEnabled: true,
      recordingAllowed: true, transcriptionAllowed: true,
      summariesAllowed: true, retentionDays: 30,
      expectedVersion: g.version }), 200);
}

/**
 * Meetings on; the manager organises a meeting with the employee.
 * Owner and hr are not in it.
 */
export async function seedMeeting(ctx: Ctx, s: Seeded,
  o: MeetingOpts = {}): Promise<{ meetingId: string; startsAt: string }> {
  await enableMeetings(ctx, s);
  const startsAt = o.startsAt ?? MEETING_START;
  const body: Record<string, unknown> = { title: o.title ?? MEETING_TITLE,
    startsAt, durationMinutes: o.durationMinutes ?? 30,
    participantUserIds: [s.employee.userId, ...(o.also ?? [])],
    recordingMode: o.recordingMode ?? "off" };
  if (o.lobby !== undefined) body.lobby = o.lobby;
  if (o.cohosts !== undefined) body.cohostUserIds = o.cohosts;
  const m = await must(call(ctx.app, s.manager.token, s.companyId, "POST",
    "/v1/meetings", body), 201);
  return { meetingId: m.id, startsAt };
}
