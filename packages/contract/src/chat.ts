import { z } from "zod";
import { Id, listOf, Timestamp } from "./primitives";

/** Plan 17 Task 6: team chat (polling sync, cursor-only stream). */
export const ChannelKind = z.enum(["public", "private", "dm"]);
export type ChannelKind = z.infer<typeof ChannelKind>;

const ChannelName = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/);

export const ChannelCreate = z.object({
  kind: z.enum(["public", "private"]),
  name: ChannelName,
  topic: z.string().max(250).optional(),
  memberUserIds: z.array(Id).max(200).optional(),
}).strict();
export type ChannelCreate = z.infer<typeof ChannelCreate>;

export const ChannelUpdate = z.object({
  name: ChannelName.optional(),
  topic: z.string().max(250).optional(),
  archived: z.boolean().optional(),
}).strict();
export type ChannelUpdate = z.infer<typeof ChannelUpdate>;

export const ChatChannel = z.object({
  id: Id,
  kind: ChannelKind,
  name: z.string().nullable(),
  topic: z.string().nullable(),
  memberCount: z.int().min(0),
  isMember: z.boolean(),
  archived: z.boolean(),
  lastSeq: z.int().min(0),
  createdBy: Id,
  createdAt: Timestamp,
});
export type ChatChannel = z.infer<typeof ChatChannel>;
export const ChatChannelList = listOf(ChatChannel);

export const DmOpen = z.object({ userId: Id }).strict();
export const MembersAdd = z.object({ userIds: z.array(Id).min(1).max(50) })
  .strict();
export const MemberParams = z.object({ id: Id, userId: Id });

export const ChatFileInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("upload"), fileId: Id }).strict(),
  z.object({ kind: z.literal("library"), documentId: Id }).strict(),
]);
export type ChatFileInput = z.infer<typeof ChatFileInput>;

export const ChatFileRef = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("upload"), fileId: Id, name: z.string(),
    mime: z.string(), size: z.int().min(0) }),
  z.object({ kind: z.literal("library"), documentId: Id,
    title: z.string() }),
]);
export type ChatFileRef = z.infer<typeof ChatFileRef>;

export const MessageCreate = z.object({
  body: z.string().min(1).max(4000),
  files: z.array(ChatFileInput).max(5).optional(),
  clientId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
}).strict();
export type MessageCreate = z.infer<typeof MessageCreate>;

export const MessageEdit = z.object({ body: z.string().min(1).max(4000) })
  .strict();

export const MessageState = z.enum(["visible", "edited", "deleted",
  "hidden", "purged"]);
export type MessageState = z.infer<typeof MessageState>;

export const ChatMessage = z.object({
  id: Id,
  channelId: Id,
  seq: z.int().min(1),
  author: z.object({ userId: Id, displayName: z.string() }),
  /** null unless the state is visible or edited. */
  body: z.string().nullable(),
  state: MessageState,
  mentions: z.array(Id),
  files: z.array(ChatFileRef),
  createdAt: Timestamp,
  editedAt: Timestamp.nullable(),
});
export type ChatMessage = z.infer<typeof ChatMessage>;
export const ChatMessageList = listOf(ChatMessage);

export const MessagesQuery = z.object({
  before: z.coerce.number().int().min(1).optional(),
  after: z.coerce.number().int().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const ChatEventType = z.enum(["message", "edit", "delete", "hide",
  "purge", "member-added", "member-removed", "channel-updated"]);
export type ChatEventType = z.infer<typeof ChatEventType>;

export const ChatEvent = z.object({
  seq: z.int().min(1),
  channelId: Id,
  type: ChatEventType,
  messageId: Id.nullable(),
});
export type ChatEvent = z.infer<typeof ChatEvent>;

export const ChatSync = z.object({
  cursor: z.int().min(0),
  events: z.array(ChatEvent),
  more: z.boolean(),
});
export type ChatSync = z.infer<typeof ChatSync>;

export const SyncQuery = z.object({ cursor: z.coerce.number().int().min(0) });

/** The event stream: `event: sync` frames carrying a cursor only. */
export const ChatStreamText = z.string();

const Reason = z.string().trim().min(3).max(500);
export const ReportCreate = z.object({ reason: Reason }).strict();
export const HideRequest = z.object({ reason: Reason }).strict();

export const ModerationItem = z.object({
  id: Id,
  messageId: Id,
  channelId: Id,
  reportedBy: z.object({ userId: Id, displayName: z.string() }),
  reason: z.string(),
  snapshot: z.string(),
  status: z.enum(["open", "hidden", "dismissed"]),
  createdAt: Timestamp,
  decidedBy: Id.nullable(),
});
export type ModerationItem = z.infer<typeof ModerationItem>;
export const ModerationList = listOf(ModerationItem);

export const ChatFileParams = z.object({ id: Id, fileId: Id });

export const ChatSettingsBody = z.object({
  enabled: z.boolean(),
  allowDms: z.boolean(),
  retentionDays: z.int().min(30).max(3650).nullable(),
}).strict();
export const ChatSettings = ChatSettingsBody.extend({
  version: z.int().min(0) });
export type ChatSettings = z.infer<typeof ChatSettings>;
export const ChatSettingsUpdate = ChatSettings.strict();
export const CHAT_DEFAULTS = { enabled: true, allowDms: true,
  retentionDays: null };
export const CHAT_RETENTION_NOTE = "The PDPL text read sets no retention " +
  "period for chat. Choose one with your adviser. Purged messages keep " +
  "only who wrote them and when.";
/** Product defaults, not law. */
export const CHAT_RATE = { posts: 30, windowSec: 60 } as const;
