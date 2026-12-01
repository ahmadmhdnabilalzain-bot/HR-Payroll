import { useMemo } from "react";
import { FeedError, dedupe, liveFeed } from "@payroll/engine";
import { useDemo } from "../demo/state";
import {
  mayPrepare,
  resolutionsOf,
  useRecon,
  useWho,
} from "../recon/model";
import { demoFeedOf, feedLinesOf } from "./feed";
import {
  FEED_PERIOD,
  figuresOf,
  refsOf,
  seedView,
  type BankFeedState,
  type FeedFigures,
} from "./model";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";

/** The feed log as shown: the closed month's read first (seedView). */
export function feedLog(d: DemoData, s: DemoState): BankFeedState {
  const p = s.bankFeed.seed?.period;
  return p === undefined ? s.bankFeed
    : seedView(s.bankFeed, d.recon.statement(p).lines);
}

/** Lines a period's feed delivered that its reconciliation matched. */
export function feedMatched(d: DemoData, s: DemoState,
  log: BankFeedState): number {
  let n = 0;
  for (const p of d.recon.periods) {
    const held = refsOf(log, p);
    if (held.size === 0 || s.recon.loaded[p] === undefined) continue;
    const r = d.recon.reconcile(p, { resolutions: resolutionsOf(s, p),
      manual: s.recon.manual, rules: s.recon.rules });
    n += r.rows.filter((x) => x.line !== null && !x.control &&
      x.klass === "matched" && held.has(x.line.reference)).length;
  }
  return n;
}
import { useSay } from "./words";

export interface FeedApi {
  demo: FeedFigures;
  /** The log as shown, the closed month's read first. */
  log: BankFeedState;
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
  const { data, state, dispatch } = useDemo();
  const r = useRecon(FEED_PERIOD);
  const who = useWho();
  const say = useSay();
  const log = useMemo(() => feedLog(data, state), [data, state]);
  const demo = useMemo(() => figuresOf(log, "demo"), [log]);
  const live = useMemo(() => figuresOf(log, "live"), [log]);
  const held = refsOf(log, FEED_PERIOD);
  const matched = useMemo(() => feedMatched(data, state, log),
    [data, state, log]);
  const locked = r.locked;
  const stamp = { by: who.by, on: who.on, period: FEED_PERIOD };
  return { demo, live, log, matched, locked, account: r.statement.account,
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
