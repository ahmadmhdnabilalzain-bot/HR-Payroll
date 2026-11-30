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
  /** The read from before the demo (the closed month), if any. Its
   * figures come from that month's statement when shown (seedView). */
  seed?: FeedSeed | null;
}

/** Who read the closed month from the feed, and on which day. */
export interface FeedSeed {
  period: ReconPeriod;
  by: string;
  on: string;
}

/** HR read September from the Demo feed on its last day (G10): the
 * status page opens with one read, as the closed month was. */
export const FEED_SEED: FeedSeed = { period: "2026-09", by: "emp-028",
  on: "2026-09-30" };

export interface FeedSlice { bankFeed: BankFeedState }

export const FEED_INITIAL: FeedSlice = { bankFeed: { pulls: [], refs: {},
  seed: FEED_SEED } };

/**
 * The log with the closed month's read put first, worked out from that
 * month's statement lines (so it always agrees with them): it is read
 * 1, every read made during the demo moves up one, and its references
 * are held for that month. Pure; the reducer never stores it.
 */
export function seedView(s: BankFeedState,
  lines: readonly { reference: string; date: string }[]): BankFeedState {
  const seed = s.seed ?? null;
  if (seed === null) return s;
  const refs = [...new Set(lines.map((l) => l.reference))];
  const through = lines.reduce<string | null>((m, l) =>
    m === null || l.date > m ? l.date : m, null);
  const first: FeedPull = { seq: 1, feed: "demo", period: seed.period,
    by: seed.by, on: seed.on, received: lines.length, added: refs.length,
    duplicates: lines.length - refs.length, through, error: "" };
  const held = s.refs[seed.period] ?? [];
  return { ...s, pulls: [first, ...s.pulls.map((p) => ({ ...p,
    seq: p.seq + 1 }))],
  refs: { ...s.refs, [seed.period]: [...new Set([...refs, ...held])] } };
}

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
