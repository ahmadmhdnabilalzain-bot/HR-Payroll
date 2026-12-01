import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { ncAudit } from "./audit";
import { NC_INITIAL, NC_ACTIONS, reduceNc, type NcAction } from "./state";
import type { NcSlice } from "./model";

declare module "../demo/state" {
  interface DemoState extends NcSlice {}
  interface ActionMap { noticeChannels: NcAction }
  interface SectionMap { "notice-channels": true }
}

const TYPES = Object.fromEntries(NC_ACTIONS.map((t) => [t, true])) as
  Record<NcAction["type"], true>;

/**
 * Chat and messaging notices (the notice channels): a company's notices
 * and sign-off requests go to two chat tools, a messaging app and SMS, all
 * Demo connectors. The company switch is the shared feature switch (OFF by
 * default, set on the Setup page). Each person turns
 * a connector on for their own address with a confirmation (HR cannot),
 * and turns it off at any time. A sign-off request can be answered from
 * the message (1 or 2), through the same chain rules as the on-screen step.
 * Pages: `#/notice-channels` (mine), `/setup` and `/log`.
 */
export default defineModule({
  id: "notice-channels",
  sections: ["notice-channels"],
  slices: () => [
    slice<NcAction>({ id: "notice-channels", initial: NC_INITIAL,
      types: TYPES, reduce: reduceNc }),
  ],
  areas: () => [{ group: "notice-channels", areas: AREAS }],
  audit: () => [audit<NcAction>(TYPES, (a, c) => ncAudit(a, c))],
});
