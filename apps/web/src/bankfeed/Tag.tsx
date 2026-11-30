import { useDemo } from "../demo/state";
import { useRecon } from "../recon/model";
import type { ReconPeriod } from "../demo/data/recon-types";
import { refsOf } from "./model";
import { feedLog } from "./useFeed";
import { useSay } from "./words";
import s from "./bankfeed.module.css";

/**
 * "Demo feed" beside a reconciliation line that arrived by the feed. It
 * shows only when the statement was read from the feed, never for a
 * picked file, so the tag is a fact, not a guess.
 */
export function useFromFeed(period: ReconPeriod):
  (reference: string) => boolean {
  const { data, state } = useDemo();
  const r = useRecon(period);
  const held = refsOf(feedLog(data, state), period);
  const by = r.loaded?.via === "demo-feed";
  return (reference) => by && held.has(reference);
}

export function FeedTag() {
  const say = useSay();
  return <span className={s.tag}>{say("tag")}</span>;
}
