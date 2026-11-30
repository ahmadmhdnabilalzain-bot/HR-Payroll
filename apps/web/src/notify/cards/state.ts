import type { DeliveryState } from "../port";
import { KINDS, type CardKind, type Tool } from "./cards";

/**
 * Chat cards (PLT-012): one company setting and an append-only post
 * log. Every action carries its own author and demo day (no clock).
 * The card JSON is never stored: it is rebuilt from the decision when
 * viewed. A log line is never deleted; only a queued line settles, once.
 */
export interface CardSettings {
  on: boolean;
  tool: Tool;
  /** A name such as finance-team, never a link or a key. */
  target: string;
  kinds: CardKind[];
}

export interface CardPost {
  seq: number;
  reference: string;
  /** Null for a test card. */
  decisionId: string | null;
  kind: CardKind | "test";
  tool: Tool;
  target: string;
  state: DeliveryState;
  /** A code: demo-delivered or demo-unreachable. */
  reason: string;
  by: string;
  on: string;
}

export interface CardsSlice {
  notifyCards: { settings: CardSettings; posts: CardPost[];
    nextSeq: number };
}

export type NewPost = Omit<CardPost, "seq" | "state" | "reason">;

export type CardsAction =
  | { type: "ncards-setting"; settings: CardSettings; by: string;
    on: string }
  | { type: "ncards-test"; post: NewPost }
  | { type: "ncards-decision"; post: NewPost }
  | { type: "ncards-settle"; reference: string; state: DeliveryState;
    reason: string; by: string; on: string };

export const CARDS_INITIAL: CardsSlice = { notifyCards: {
  settings: { on: false, tool: "teams", target: "finance-team",
    kinds: [...KINDS] },
  posts: [], nextSeq: 1 } };

export function reduceCards<S extends CardsSlice>(s: S, a: CardsAction): S {
  const c = s.notifyCards;
  switch (a.type) {
    case "ncards-setting":
      return { ...s, notifyCards: { ...c, settings: a.settings } };
    case "ncards-test":
    case "ncards-decision":
      // Nothing is posted while the setting is off.
      if (!c.settings.on) return s;
      return { ...s, notifyCards: { ...c, nextSeq: c.nextSeq + 1,
        posts: [...c.posts, { ...a.post, seq: c.nextSeq, state: "queued",
          reason: "" }] } };
    case "ncards-settle":
      return { ...s, notifyCards: { ...c, posts: c.posts.map((p) =>
        p.reference === a.reference && p.state === "queued"
          ? { ...p, state: a.state, reason: a.reason } : p) } };
  }
}
