import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as EINV_AREAS } from "./areas";
import { einvAudit } from "./audit";
import { EINV_INITIAL, type EinvSlice } from "./model";
import { EINV_ACTIONS, reduceEinv, type EinvAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends EinvSlice {}
  interface ActionMap { einvoice: EinvAction }
  interface SectionMap { einvoice: true }
}

const TYPES = Object.fromEntries(EINV_ACTIONS.map((t) => [t, true])) as
  Record<EinvAction["type"], true>;

/**
 * E-invoicing readiness (Finance): checks of the invoice data, the
 * dates the engine's rule pack holds, a report on the letterhead and a
 * generic structured export with a checksum. No provider is appointed
 * or connected; nothing is sent to any authority. The log of exports
 * is the only state; the invoices themselves are read, never changed.
 */
export default defineModule({
  id: "einvoice",
  title: "E-invoicing readiness",
  sections: ["einvoice"],
  slices: () => [
    slice<EinvAction>({ id: "einvoice",
      initial: { einvoice: EINV_INITIAL }, types: TYPES,
      reduce: reduceEinv }),
  ],
  areas: () => [{ group: "einvoice", areas: EINV_AREAS }],
  audit: () => [audit<EinvAction>(TYPES, (a, c) => einvAudit(a, c))],
});
