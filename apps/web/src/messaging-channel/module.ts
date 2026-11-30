import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { msgAudit } from "./audit";
import { MSG_INITIAL, type MsgSlice } from "./model";
import { MSG_ACTIONS, reduceMsg, type MsgAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends MsgSlice {}
  interface ActionMap { messaging: MsgAction }
  interface SectionMap { messaging: true }
}

const TYPES = Object.fromEntries(MSG_ACTIONS.map((t) => [t, true])) as
  Record<MsgAction["type"], true>;

/**
 * The messaging channel (LEDGER 24cw): how a notice, or a locked
 * payslip link, would reach a person's phone through a messaging app,
 * behind a port with a Demo channel. Each person turns it on for their
 * own phone with a confirmation (HR cannot), and may turn it off at any
 * time. Nothing is sent to anyone, and no message holds an amount.
 * Pages: `#/messaging` (mine), `/setup` and `/log` (HR, GM).
 */
export default defineModule({
  id: "messaging-channel",
  sections: ["messaging"],
  slices: () => [
    slice<MsgAction>({ id: "messaging", initial: MSG_INITIAL,
      types: TYPES, reduce: reduceMsg }),
  ],
  areas: () => [{ group: "messaging-channel", areas: AREAS }],
  audit: () => [audit<MsgAction>(TYPES, (a, c) => msgAudit(a, c))],
});
