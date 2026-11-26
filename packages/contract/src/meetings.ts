import { z } from "zod";
import { Id, IsoDate, listOf, Timestamp } from "./primitives";

export const MeetingStatus = z.enum(["scheduled", "live", "ended",
  "cancelled"]);
export type MeetingStatus = z.infer<typeof MeetingStatus>;

/** Non-recorded is the default (Global Constraints). */
export const RecordingMode = z.enum(["off", "with-consent"]);
export type RecordingMode = z.infer<typeof RecordingMode>;

export const ParticipantStatus = z.enum(["invited", "waiting", "admitted",
  "denied", "removed", "left"]);
export type ParticipantStatus = z.infer<typeof ParticipantStatus>;

export const MeetingRoleSchema = z.enum(["host", "cohost", "participant"]);
export type MeetingRoleName = z.infer<typeof MeetingRoleSchema>;

/** Product defaults, not law or a provider limit (Ruling 8). */
export const MEETING_LIMITS = {
  maxParticipants: 50,
  joinOpensMinutesBefore: 15,
  closeGraceMinutes: 30,
  tokenTtlSeconds: 600,
} as const;
export const MEETING_LIMITS_NOTE = "Product defaults, not law or a " +
  "provider limit.";

const Title = z.string().trim().min(1).max(120);
const Invitees = z.array(Id).min(1)
  .max(MEETING_LIMITS.maxParticipants - 1)
  .refine((ids) => new Set(ids).size === ids.length,
    { message: "participants must be unique" });

const cohostsInside = (b: { participantUserIds?: string[] | undefined;
  cohostUserIds?: string[] | undefined }) => b.cohostUserIds === undefined ||
  (b.participantUserIds !== undefined &&
    b.cohostUserIds.every((id) => b.participantUserIds!.includes(id)));

const Fields = z.object({
  title: Title,
  startsAt: Timestamp,
  durationMinutes: z.number().int().min(15).max(480),
  participantUserIds: Invitees,
  cohostUserIds: z.array(Id).max(MEETING_LIMITS.maxParticipants - 1)
    .optional(),
  recordingMode: RecordingMode.optional(),
  lobby: z.boolean().optional(),
});

export const MeetingCreate = Fields.refine(cohostsInside,
  { path: ["cohostUserIds"], message: "co-hosts must be participants" });
export type MeetingCreate = z.infer<typeof MeetingCreate>;

/** A cohost list needs the participant list it refers to. */
export const MeetingUpdate = Fields.partial().refine(cohostsInside,
  { path: ["cohostUserIds"], message: "co-hosts must be participants" })
  .refine((b) => Object.keys(b).length > 0, { message: "nothing to change" });
export type MeetingUpdate = z.infer<typeof MeetingUpdate>;

export const MeetingParticipant = z.object({
  userId: Id,
  displayName: z.string(),
  role: MeetingRoleSchema,
  status: ParticipantStatus,
});
export type MeetingParticipant = z.infer<typeof MeetingParticipant>;

const Base = z.object({
  id: Id,
  title: z.string(),
  startsAt: Timestamp,
  endsAt: Timestamp,
  durationMinutes: z.number().int(),
  status: MeetingStatus,
  organiserUserId: Id,
  recordingMode: RecordingMode,
  lobby: z.boolean(),
  locked: z.boolean(),
  sequence: z.number().int().min(0),
  myRole: MeetingRoleSchema,
  createdAt: Timestamp,
  endedAt: Timestamp.nullable(),
});

export const Meeting = Base.extend({
  participants: z.array(MeetingParticipant),
});
export type Meeting = z.infer<typeof Meeting>;

/** A list row: the meeting without its participant list. */
export const MeetingListItem = Base.extend({
  participantCount: z.number().int().min(1),
});
export type MeetingListItem = z.infer<typeof MeetingListItem>;
export const MeetingList = listOf(MeetingListItem);

export const MeetingQuery = z.object({
  from: IsoDate.optional(),
  to: IsoDate.optional(),
  status: MeetingStatus.optional(),
});
export type MeetingQuery = z.infer<typeof MeetingQuery>;
