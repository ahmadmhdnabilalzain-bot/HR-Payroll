import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { epAudit } from "./audit";
import {
  EP_ACTIONS,
  EP_INITIAL,
  reduceEsignProvider,
  type EpAction,
  type EpSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends EpSlice {}
  interface ActionMap { esignProvider: EpAction }
  interface SectionMap { "esign-provider": true }
}

const TYPES = Object.fromEntries(EP_ACTIONS.map((t) => [t, true])) as
  Record<EpAction["type"], true>;

/**
 * Digital signature providers (the outside signature service): one
 * port with a Demo signature provider, switched off until HR turns it
 * on in the feature switch (`featureOn["esign-provider"]`). Built-in
 * signing stays the default and the fallback. Pages:
 * `#/esign-provider/setup` (the registry and the switch),
 * `/send` (send a document) and `/status` (each document's envelope).
 */
export default defineModule({
  id: "esign-provider",
  sections: ["esign-provider"],
  slices: () => [
    slice<EpAction>({ id: "esignProvider", initial: EP_INITIAL,
      types: TYPES, reduce: reduceEsignProvider }),
  ],
  areas: () => [{ group: "esign-provider", areas: AREAS }],
  audit: () => [audit<EpAction>(TYPES, (a, c) => epAudit(a, c))],
});
