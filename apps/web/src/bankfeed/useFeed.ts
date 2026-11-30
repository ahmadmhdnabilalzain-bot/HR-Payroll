import { useMemo } from "react";
import { FeedError, dedupe, liveFeed } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { mayPrepare, useRecon, useWho } from "../recon/model";
import { demoFeedOf, feedLinesOf } from "./feed";
import { FEED_PERIOD, figuresOf, refsOf, type FeedFigures } from "./model";
import { useSay } from "./words";

export interface FeedApi {
  demo: FeedFigures;
  live: FeedFigures;
  /** Lines the feed delivered that the reconciliation has matched. */
  matched: number;
  /** The statement's account, in the company's own words. */
  account: string;
  /** HR reads; the month must not be signed off. */
  canRead: boolean;
  locked: boolean;
  /** Reads the Demo feed into the reconciliation. */
  readDemo(): Promise<{ added: number; duplicates: number }>;
  /** Tries the live feed; with no transport it records the refusal. */
  tryLive(): Promise<void>;
}

/** The feed log, the reconciliation it delivers into, and the reads. */
export function useFeed(): FeedApi {
  const { state, dispatch } = useDemo();
  const r = useRecon(FEED_PERIOD);
  const who = useWho();
  const say = useSay();
  const log = state.bankFeed;
  const demo = useMemo(() => figuresOf(log, "demo"), [log]);
  const live = useMemo(() => figuresOf(log, "live"), [log]);
  const held = refsOf(log, FEED_PERIOD);
  const matched = r.loaded === null ? 0 : r.result.rows.filter((x) =>
    x.line !== null && !x.control && x.klass === "matched" &&
    held.has(x.line.reference)).length;
  const locked = r.locked;
  const stamp = { by: who.by, on: who.on, period: FEED_PERIOD };
  return { demo, live, matched, locked, account: r.statement.account,
    canRead: mayPrepare(state) && !locked,
    async readDemo() {
      const feed = demoFeedOf(r.statement);
      const got = await feed.pull(demo.lastGood?.through ?? null);
      // A statement already loaded by a file holds these references.
      const known = new Set(held);
      if (r.loaded !== null && r.loaded.via !== "demo-feed") {
        for (const l of feedLinesOf(r.statement)) known.add(l.reference);
      }
      const { fresh, duplicates } = dedupe(known, got.lines);
      dispatch({ type: "feed-pull", fresh: fresh.map((l) => l.reference),
        pull: { ...stamp, feed: "demo", received: got.lines.length,
          added: fresh.length, duplicates: duplicates.length,
          through: got.through, error: "" } });
      if (r.loaded === null) {
        dispatch({ type: "recon-load", period: FEED_PERIOD, loaded: {
          ...who, via: "demo-feed",
          file: say("recon.file", { account: r.statement.account }) } });
      }
      return { added: fresh.length, duplicates: duplicates.length };
    },
    async tryLive() {
      try {
        await liveFeed({ id: "live", name: "" }).pull(null);
      } catch (e) {
        if (!(e instanceof FeedError) || e.code !== "NOT_CONNECTED") throw e;
        dispatch({ type: "feed-pull", fresh: [], pull: { ...stamp,
          feed: "live", received: 0, added: 0, duplicates: 0,
          through: null, error: "NOT_CONNECTED" } });
      }
    } };
}
