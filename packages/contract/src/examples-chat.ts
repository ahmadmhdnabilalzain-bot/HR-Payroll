import {
  CHAT_DEFAULTS,
  type ChatChannel,
  type ChatMessage,
  type ModerationItem,
} from "./chat";

const ID = "00000000-0000-4000-8000-000000001721";
const USER = "00000000-0000-4000-8000-000000001722";
const AT = "2026-03-01T08:00:00.000Z";

const channel: ChatChannel = { id: ID, kind: "public", name: "general",
  topic: null, memberCount: 2, isMember: true, archived: false, lastSeq: 1,
  createdBy: USER, createdAt: AT };

const message: ChatMessage = { id: ID, channelId: ID, seq: 1,
  author: { userId: USER, displayName: "Sara" }, body: "Hello team",
  state: "visible", mentions: [], files: [], createdAt: AT, editedAt: null };

const report: ModerationItem = { id: ID, messageId: ID, channelId: ID,
  reportedBy: { userId: USER, displayName: "Sara" }, reason: "Rude",
  snapshot: "Hello team", status: "open", createdAt: AT, decidedBy: null };

/** One valid example per Plan 17 Task 6 schema. */
export const CHAT_EXAMPLES: Readonly<Record<string, unknown>> = {
  ChannelCreate: { kind: "public", name: "general" },
  ChannelUpdate: { topic: "Team news" },
  ChatChannel: channel,
  ChatChannelList: { items: [channel] },
  DmOpen: { userId: USER },
  MembersAdd: { userIds: [USER] },
  ChatFileRef: { kind: "library", documentId: ID, title: "Handbook" },
  MessageCreate: { body: "Hello team", clientId: "c-1" },
  MessageEdit: { body: "Hello everyone" },
  ChatMessage: message,
  ChatMessageList: { items: [message] },
  ChatEvent: { seq: 1, channelId: ID, type: "message", messageId: ID },
  ChatSync: { cursor: 1, events: [{ seq: 1, channelId: ID,
    type: "message", messageId: ID }], more: false },
  ChatStreamText: "event: sync\ndata: {\"cursor\":1}\n\n",
  ReportCreate: { reason: "Rude message" },
  HideRequest: { reason: "Breaks the rules" },
  ModerationItem: report,
  ModerationList: { items: [report] },
  ChatSettings: { ...CHAT_DEFAULTS, version: 0 },
  ChatSettingsUpdate: { ...CHAT_DEFAULTS, version: 0 },
};
