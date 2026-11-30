import type { ReconPeriod } from "../demo/data/recon-types";

/**
 * The bank feed's own log (LEDGER 24dj). It holds one thing: each time
 * someone read a feed, what came back. It is append-only; the lines
 * themselves live in the reconciliation's statement (the feed delivers
 * into it), so nothing here holds an amount, an account or a name.
 */
export type FeedKey = "demo" | "live";

/** The feed delivers the month the pay run is on. */
export const FEED_PERIOD: ReconPeriod = "2026-10";

export interface FeedPull {
  /** 1, 2, 3 ... in the order pulled. */
  seq: number;
  feed: FeedKey;
  period: ReconPeriod;
  /** The person's employee id. */
  by: string;
  /** ISO: the demo's AS_OF day. */
  on: string;
  received: number;
  /** References kept for the first time. */
  added: number;
  /** References already held, or repeated, and so skipped. */
  duplicates: number;
  /** Latest line date this pull read, ISO, or null. */
  through: string | null;
  /** A stable code, "" when the read worked. */
  error: "" | "NOT_CONNECTED";
}

export interface BankFeedState {
  pulls: FeedPull[];
  /** Period to the bank references the feed has delivered. */
  refs: Partial<Record<ReconPeriod, string[]>>;
}

export interface FeedSlice { bankFeed: BankFeedState }

export const FEED_INITIAL: FeedSlice = { bankFeed: { pulls: [], refs: {} } };

/** What one feed's row on the status page is made of. */
export interface FeedFigures {
  feed: FeedKey;
  pulls: FeedPull[];
  last: FeedPull | null;
  /** The last pull that worked, for "last read". */
  lastGood: FeedPull | null;
  received: number;
  added: number;
  duplicates: number;
  errors: number;
}

export function figuresOf(s: BankFeedState, feed: FeedKey): FeedFigures {
  const pulls = s.pulls.filter((p) => p.feed === feed);
  const good = pulls.filter((p) => p.error === "");
  const sum = (f: (p: FeedPull) => number): number =>
    pulls.reduce((n, p) => n + f(p), 0);
  return { feed, pulls, last: pulls[pulls.length - 1] ?? null,
    lastGood: good[good.length - 1] ?? null,
    received: sum((p) => p.received), added: sum((p) => p.added),
    duplicates: sum((p) => p.duplicates),
    errors: pulls.filter((p) => p.error !== "").length };
}

/** The references the feed holds for a period. */
export const refsOf = (s: BankFeedState, p: ReconPeriod):
  ReadonlySet<string> => new Set(s.refs[p] ?? []);
