import { audit, defineModule, slice } from "../kernel/define";
import {
  FLEET_INITIAL,
  type FleetAction,
  type FleetSlice,
  reduceFleet,
} from "../demo/fleet-state";
import { AREAS as FLEET_AREAS } from "../nav/areas/fleet";
import { fine, reminder, vehicle } from "./resolve";
import { fleetAudit } from "./audit";
import { fleetNotes } from "./work";

declare module "../demo/state" {
  interface DemoState extends FleetSlice {}
  interface ActionMap { fleet: FleetAction }
  interface SectionMap { fleet: true }
}
declare module "../item/href" {
  interface ItemKindMap { vehicle: true }
  interface ItemKindMap { fine: true }
  interface ItemKindMap { "fleet-reminder": true }
}
declare module "../item/types" {
  interface FixMap {
    fleet: { kind: "fleet"; of: "vehicle" | "fine" |
      "reminder"; id: string };
  }
}

export default defineModule({
  id: "fleet",
  sections: ["fleet"],
  itemKinds: ["vehicle", "fine", "fleet-reminder"],
  slices: () => [
    slice<FleetAction>({ id: "fleet", initial: FLEET_INITIAL,
      types: {
        "fleet-log": true, "fleet-unlog": true,
      },
      reduce: reduceFleet }),
  ],
  areas: () => [{ group: "fleet", areas: FLEET_AREAS }],
  resolvers: () => ({
    vehicle: vehicle,
    fine: fine,
    "fleet-reminder": reminder,
  }),
  audit: () => [
    audit<FleetAction>({
      "fleet-log": true, "fleet-unlog": true,
    }, (a, c) =>
      fleetAudit(a, c.s, c.d, c.make, c.who)),
  ],
  notes: () => [
    { id: "fleet", place: "main",
      provide: (d, s) => fleetNotes(d, s) },
  ],
});
