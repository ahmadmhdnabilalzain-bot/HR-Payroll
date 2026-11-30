import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { connAudit } from "./audit";
import { CONN_INITIAL, type ConnSlice } from "./model";
import { CONN_ACTIONS, reduceConn, type ConnAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends ConnSlice {}
  interface ActionMap { connectors: ConnAction }
}

const TYPES = Object.fromEntries(CONN_ACTIONS.map((t) => [t, true])) as
  Record<ConnAction["type"], true>;

/**
 * Named connectors (LEDGER 24cv, which supersedes 24ci and 24cj for
 * named connectors). Eight demo adapters: four accounting packages and
 * four ERP systems, named only by category. Each writes the journals in
 * a generic import layout, with its own account mapping, and checks a
 * supplier or customer file in that layout. They call no system and
 * name no vendor.
 */
export default defineModule({
  id: "connectors",
  title: "Named connectors",
  slices: () => [
    slice<ConnAction>({ id: "connectors", initial: CONN_INITIAL,
      types: TYPES, reduce: reduceConn }),
  ],
  areas: () => [{ group: "connectors", areas: AREAS }],
  audit: () => [audit<ConnAction>(TYPES, (a, c) => connAudit(a, c))],
});
