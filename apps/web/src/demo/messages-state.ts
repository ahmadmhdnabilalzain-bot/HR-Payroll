import type { ChatMessage, Conversation } from "./data/messages-types";

/**
 * In-app messages written during the demo: one slice in the demo
 * store. Sent messages and new conversations are append only (a chat
 * is a record of what was said; nothing is taken back silently).
 * Reads, acknowledgements and poll votes are per person. Nobody
 * replies on their own: a new chat shows Sent and Delivered until the
 * other person (a role switch away) opens it.
 */
export interface MessagesSlice {
  chatConvs: Conversation[];
  chatSent: ChatMessage[];
  /** `${personId}|${conversationId}` to the last message read. */
  chatReads: Record<string, string>;
  /** `${personId}|${messageId}` to the demo time of the acknowledgement. */
  chatAcks: Record<string, string>;
  /** `${personId}|${messageId}` to the poll option chosen. */
  chatVotes: Record<string, string>;
  nextChat: number;
}

export type MessagesAction =
  | { type: "chat-start"; conv: Conversation }
  | { type: "chat-send"; message: ChatMessage }
  | { type: "chat-read"; by: string; conversationId: string;
    messageId: string }
  | { type: "chat-ack"; by: string; messageId: string; at: string }
  | { type: "chat-vote"; by: string; messageId: string; optionId: string };

export const MESSAGES_INITIAL: MessagesSlice = { chatConvs: [],
  chatSent: [], chatReads: {}, chatAcks: {}, chatVotes: {}, nextChat: 1 };

export const chatKey = (personId: string, id: string): string =>
  `${personId}|${id}`;

/** The id the next message or conversation gets. */
export const nextChatId = (s: MessagesSlice, kind: "m" | "c"): string =>
  `chat-${kind}-${String(s.nextChat)}`;

export function reduceMessages<S extends MessagesSlice>(s: S,
  a: MessagesAction): S {
  switch (a.type) {
    case "chat-start":
      if (s.chatConvs.some((x) => x.id === a.conv.id)) return s;
      return { ...s, chatConvs: [...s.chatConvs, a.conv],
        nextChat: s.nextChat + 1 };
    case "chat-send":
      if (s.chatSent.some((x) => x.id === a.message.id)) return s;
      return { ...s, chatSent: [...s.chatSent, a.message],
        nextChat: s.nextChat + 1,
        chatReads: { ...s.chatReads, [chatKey(a.message.fromId,
          a.message.conversationId)]: a.message.id } };
    case "chat-read": {
      const k = chatKey(a.by, a.conversationId);
      if (s.chatReads[k] === a.messageId) return s;
      return { ...s, chatReads: { ...s.chatReads, [k]: a.messageId } };
    }
    case "chat-ack": {
      const k = chatKey(a.by, a.messageId);
      if (s.chatAcks[k] !== undefined) return s;
      return { ...s, chatAcks: { ...s.chatAcks, [k]: a.at } };
    }
    case "chat-vote": {
      const k = chatKey(a.by, a.messageId);
      if (s.chatVotes[k] === a.optionId) return s;
      return { ...s, chatVotes: { ...s.chatVotes, [k]: a.optionId } };
    }
  }
}
