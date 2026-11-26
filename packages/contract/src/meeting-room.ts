import { z } from "zod";
import {
  MeetingParticipant,
  MeetingRoleSchema,
  MeetingStatus,
  ParticipantStatus,
} from "./meetings";
import { Id, Timestamp } from "./primitives";

/** Task 3: what a join call answers. Saying no never blocks joining. */
export const JoinResult = z.discriminatedUnion("state", [
  z.object({ state: z.literal("waiting"),
    reason: z.enum(["lobby", "recording-consent-required"]) }),
  z.object({ state: z.literal("admitted"), serverUrl: z.string(),
    token: z.string(), expiresAt: Timestamp, role: MeetingRoleSchema }),
]);
export type JoinResult = z.infer<typeof JoinResult>;

export const RecordingBanner = z.object({
  en: z.string(),
  ar: z.string(),
  arReviewed: z.literal(false),
});

export const RoomState = z.object({
  meetingId: Id,
  status: MeetingStatus,
  locked: z.boolean(),
  recording: z.object({ active: z.boolean(),
    startedAt: Timestamp.nullable() }),
  /** Shown to everyone in the room while a recording runs (Task 5). */
  banner: RecordingBanner.nullable(),
  me: z.object({ role: MeetingRoleSchema, status: ParticipantStatus }),
  participants: z.array(MeetingParticipant),
  /** Hosts and co-hosts only; empty for everyone else. */
  lobby: z.array(z.object({ userId: Id, displayName: z.string(),
    since: Timestamp })),
});
export type RoomState = z.infer<typeof RoomState>;

export const ParticipantParams = z.object({ id: Id, userId: Id });

export const LockRequest = z.object({ locked: z.boolean() });
export type LockRequest = z.infer<typeof LockRequest>;
