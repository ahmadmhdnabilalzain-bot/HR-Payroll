import type { Fils } from "../money";

/**
 * The bank feed port (LEDGER 24dj). A feed is how a bank's statement
 * lines reach the books without a person pasting a file: it can be
 * described, read from a date, and asked for its status. This file holds
 * only types: no network, no clock, no randomness.
 *
 * Rules that shape every type here:
 * - no bank is assumed: a real connector exists on paper and refuses
 *   with `NOT_CONNECTED` until a transport is written for a named bank;
 * - no credential in any type: a real connector carries only the NAME of
 *   a secret (`secretRef`), resolved by whoever builds the transport;
 * - a line is identified by the bank's own reference, so a second read
 *   that repeats lines adds nothing twice (see `dedupe`).
 */

export type FeedId = "demo" | "live";

export const FEED_IDS: readonly FeedId[] = ["demo", "live"];

/** The per-client setting of a feed. `name` is a display name. */
export interface FeedSetting {
  id: FeedId;
  name: string;
  /** Live only: the NAME of a secret, never its value. */
  secretRef?: string;
}

export interface FeedDescription {
  id: FeedId;
  name: string;
  /** True: nothing real is contacted; no screen may read it as a link. */
  simulated: boolean;
  labelKey: string;
  helpKey: string;
}

/** One statement line, as a feed delivers it. */
export interface FeedLine {
  /** The bank's own reference: the key a line is deduplicated by. */
  reference: string;
  /** ISO date (YYYY-MM-DD) the bank booked it. */
  date: string;
  valueDate: string;
  narrative: string;
  direction: "debit" | "credit";
  amount: Fils;
}

export interface PullResult {
  /** Lines dated on or after `since`, oldest first. */
  lines: readonly FeedLine[];
  /** The latest line date read, or `since` when nothing came. */
  through: string | null;
}

export type FeedState = "connected" | "not-connected";

export interface FeedStatus {
  state: FeedState;
  /** True: the answer is the demo's own, not a bank's. */
  simulated: boolean;
}

/**
 * The port. `pull` is a function of `since` alone for the demo feed (no
 * memory between calls), so a page that reloads reads the same answer.
 * There is deliberately nothing that writes to a bank.
 */
export interface BankFeed {
  describe(): FeedDescription;
  /** `since` null: from the start. The read is inclusive of `since`. */
  pull(since: string | null): Promise<PullResult>;
  status(): Promise<FeedStatus>;
}

export type FeedErrorCode = "NOT_CONNECTED" | "BAD_SETTING" | "BAD_LINE";

/** Why a feed refused; `code` is stable, the message is for logs. */
export class FeedError extends Error {
  readonly code: FeedErrorCode;
  constructor(code: FeedErrorCode, message: string) {
    super(message);
    this.name = "FeedError";
    this.code = code;
  }
}
