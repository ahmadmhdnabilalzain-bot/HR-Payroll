import type { Fils } from "@payroll/engine";
import type {
  Checklist,
  CostKind,
  PermittedUse,
  VehicleStatus,
} from "./data/fleet-types";

/**
 * Fleet during the demo. One append-only log of what people did: a car
 * given or taken back, a status, a reading, a cost, a driver picked for
 * a fine, a fine acknowledged, paid by the company, proposed for
 * recovery, signed off, disputed or closed. Everything else (who holds a
 * car, the status of a fine, the payables, the costs, the reminders) is
 * worked out from the log and the seeded data in src/fleet/model.ts, and
 * every RULE (a licence that has ended, a payable signed by its own
 * maker) lives there too, so an event that breaks a rule changes nothing
 * even when dispatched by hand. An undo takes the entry off again.
 *
 * It never writes pay data and never makes an approval: fines are not
 * in "Waiting for a decision".
 */
export type FleetRole = "hr" | "gm" | "manager" | "employee" | "it";

interface Base {
  seq: number;
  /** The person acting. */
  by: string;
  role: FleetRole;
  /** ISO: the demo's today. */
  on: string;
}

export type FleetEvent = Base & (
  | { kind: "assign"; vehicleId: string; employeeId: string; at: string;
    use: PermittedUse; sheet: Checklist }
  | { kind: "return"; vehicleId: string; at: string; sheet: Checklist }
  | { kind: "status"; vehicleId: string; status: VehicleStatus }
  | { kind: "odometer"; vehicleId: string; km: number }
  | { kind: "service"; vehicleId: string; km: number; amount: Fils;
    note: string }
  | { kind: "cost"; vehicleId: string; cost: CostKind; amount: Fils;
    note: string }
  | { kind: "driver"; fineId: string; employeeId: string }
  | { kind: "ack"; fineId: string }
  | { kind: "pay"; fineId: string }
  | { kind: "recover"; fineId: string }
  | { kind: "sign"; fineId: string; of: "payable" | "recovery";
    verdict: "sign" | "decline"; reason?: string }
  | { kind: "recovered"; fineId: string }
  | { kind: "dispute"; fineId: string; note: string; taskId: string }
  | { kind: "close"; fineId: string });

type Drop<E> = E extends FleetEvent ? Omit<E, "seq"> : never;
export type FleetDraft = Drop<FleetEvent>;

export interface FleetSlice {
  fleetLog: FleetEvent[];
  /** Counter for seq: made in the reducer (StrictMode safe). */
  nextFleet: number;
}

export type FleetAction =
  | { type: "fleet-log"; event: FleetDraft }
  | { type: "fleet-unlog"; seq: number };

export const FLEET_INITIAL: FleetSlice = { fleetLog: [], nextFleet: 1 };

export function reduceFleet<S extends FleetSlice>(s: S, a: FleetAction): S {
  switch (a.type) {
    case "fleet-log":
      return { ...s, fleetLog: [...s.fleetLog, { ...a.event,
        seq: s.nextFleet } as FleetEvent], nextFleet: s.nextFleet + 1 };
    case "fleet-unlog":
      return { ...s, fleetLog: s.fleetLog.filter((e) => e.seq !== a.seq) };
  }
}
