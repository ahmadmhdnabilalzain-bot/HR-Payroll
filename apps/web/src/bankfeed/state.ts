import type { FeedPull, FeedSlice } from "./model";

/**
 * The reducer for the feed log. It is only ever added to: a pull is
 * written down once, whole, with the references it kept. A pull that
 * failed keeps no reference. Nothing here touches the reconciliation;
 * the page dispatches the statement's own load beside it.
 */
export type FeedAction = { type: "feed-pull";
  pull: Omit<FeedPull, "seq">; fresh: string[] };

export const FEED_ACTIONS = ["feed-pull"] as const;

export function reduceFeed<S extends FeedSlice>(s: S, a: FeedAction): S {
  const f = s.bankFeed;
  const held = new Set(f.refs[a.pull.period] ?? []);
  const fresh = a.pull.error === "" ? a.fresh.filter((r) => !held.has(r))
    : [];
  const pull: FeedPull = { ...a.pull, seq: f.pulls.length + 1,
    added: fresh.length };
  return { ...s, bankFeed: { ...f, pulls: [...f.pulls, pull],
    refs: fresh.length === 0 ? f.refs : { ...f.refs,
      [a.pull.period]: [...held, ...fresh] } } };
}
