import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { demoConnAudit } from "./audit";
import {
  DEMO_CONN_INITIAL,
  DEMO_CONN_TYPES,
  reduceDemoConn,
  type DemoConnAction,
  type DemoConnSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends DemoConnSlice {}
  interface ActionMap { demoConnectors: DemoConnAction }
  interface SectionMap { "demo-connectors": true }
}

/**
 * Demo connectors: two labelled connectors on one interface
 * (connector.ts). The Sales system (Demo connector) brings fictional
 * opportunities into the CRM; the Issue tracker (Demo connector) keeps
 * fictional issues and project tasks in step both ways. Each has a field
 * mapping (read only, a row can be switched off), a run button and an
 * append-only run log. Nothing is sent outside the app, and no vendor is
 * named or claimed to endorse it. OFF by default (`sectors: []`); switch
 * it on with `?on=demo-connectors`. The existing module `connectors`
 * (Named connectors) is a different module and is not touched.
 */
export default defineModule({
  id: "demo-connectors",
  title: "Demo connectors",
  sectors: [],
  requires: ["crm", "tasks"],
  sections: ["demo-connectors"],
  slices: () => [
    slice<DemoConnAction>({ id: "demo-connectors",
      initial: DEMO_CONN_INITIAL, types: DEMO_CONN_TYPES,
      reduce: reduceDemoConn }),
  ],
  areas: () => [{ group: "demo-connectors", areas: AREAS }],
  audit: () => [audit<DemoConnAction>(DEMO_CONN_TYPES, (a, c) =>
    demoConnAudit(a, c))],
});
