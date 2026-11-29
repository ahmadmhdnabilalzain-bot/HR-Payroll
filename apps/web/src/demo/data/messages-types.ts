import type {
  ChatAudience,
  ChatFile,
  ChatKind,
  ChatMessage,
  ChatPoll,
  ChatPollOption,
  ChatRef,
  ChatRefKind,
  ChatSeed,
  Conversation,
  Presence,
} from "@payroll/demo-data";

/**
 * In-app messages, as the screens read them. Built in messages.ts,
 * which only adapter.ts imports. Package shapes are re-exported as
 * types so screens never import the package.
 */
export type {
  ChatAudience,
  ChatFile,
  ChatKind,
  ChatMessage,
  ChatPoll,
  ChatPollOption,
  ChatRef,
  ChatRefKind,
  ChatSeed,
  Conversation,
  Presence,
};

export interface MessagesData {
  /** The demo clock, `YYYY-MM-DDTHH:MM`. */
  now: string;
  /** The footer line under every chat screen. */
  privacy: string;
  seed(): ChatSeed;
  presence(personId: string): Presence;
  inAudience(a: ChatAudience | null, personId: string): boolean;
  audienceOf(a: ChatAudience | null): string[];
  /** "Today", "Yesterday" or a short date. */
  dayText(at: string): string;
}
