import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as FEED_AREAS } from "./areas";
import { feedAudit } from "./audit";
import { FEED_INITIAL } from "./model";
import { FEED_ACTIONS, reduceFeed, type FeedAction } from "./state";
import type { FeedSlice } from "./model";

declare module "../demo/state" {
  interface DemoState extends FeedSlice {}
  interface ActionMap { bankfeed: FeedAction }
}

const TYPES = Object.fromEntries(FEED_ACTIONS.map((t) => [t, true])) as
  Record<FeedAction["type"], true>;

/**
 * Bank feeds (LEDGER 24dj): a port for a bank's statement lines, a
 * clearly labelled Demo feed that contacts no one, and the status page
 * `#/ledger/feed` (the ledger view routes it here). The Demo feed
 * delivers its lines into the bank reconciliation; a live feed refuses
 * until a transport exists. No bank is assumed.
 */
export default defineModule({
  id: "bankfeed",
  title: "Bank feeds",
  slices: () => [
    slice<FeedAction>({ id: "bankfeed", initial: FEED_INITIAL,
      types: TYPES, reduce: reduceFeed }),
  ],
  areas: () => [{ group: "bankfeed", areas: FEED_AREAS }],
  audit: () => [audit<FeedAction>(TYPES, (a, c) => feedAudit(a, c))],
});
