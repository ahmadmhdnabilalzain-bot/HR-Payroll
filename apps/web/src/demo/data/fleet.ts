import {
  ACCESSORIES,
  assignRefusal,
  carOf,
  CONDITION_TEXT,
  COST_KIND_TEXT,
  DRIVING_LICENCES,
  driverAt,
  FLEET_ASSIGNMENTS,
  FLEET_CHARGES,
  FLEET_COSTS,
  FLEET_FINES,
  FLEET_VEHICLES,
  heldNow,
  licenceOf,
  licenceState,
  mayDrive,
  plateText,
  REFUSAL_TEXT,
  serviceDue,
  USE_TEXT,
  VEHICLE_STATUS_TEXT,
  vehicleName,
  type DemoCompany,
} from "@payroll/demo-data";
import type { FleetData } from "./fleet-types";

/** Fleet data. Imported only by adapter.ts. */
export function adaptFleet(c: DemoCompany): FleetData {
  return {
    vehicles: FLEET_VEHICLES, assignments: FLEET_ASSIGNMENTS,
    licences: DRIVING_LICENCES, fines: FLEET_FINES,
    charges: FLEET_CHARGES, costs: FLEET_COSTS, accessories: ACCESSORIES,
    statusText: VEHICLE_STATUS_TEXT, useText: USE_TEXT,
    conditionText: CONDITION_TEXT, refusalText: REFUSAL_TEXT,
    costKindText: COST_KIND_TEXT, plateText, vehicleName, driverAt,
    heldNow, carOf, licenceOf: (id) => licenceOf(DRIVING_LICENCES, id),
    licenceState, assignRefusal, serviceDue,
    mayDrive: (on) => mayDrive(c, on),
  };
}
