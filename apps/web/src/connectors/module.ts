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
 * named connectors). Eight mappers: Xero, QuickBooks, Zoho Books, Tally,
 * SAP, Oracle, Odoo and Dynamics. Each writes the journals in the
 * target's own import layout, with its own account mapping, and checks
 * a supplier or customer file in that layout. They are NOT partner
 * certifications and call no system: the vendor's name is a plain label
 * and the layout is modelled on the product's published import format.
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
