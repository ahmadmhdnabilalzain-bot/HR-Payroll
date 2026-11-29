import type { FleetCharge } from "../demo/data/fleet-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { canSee, personFor } from "../demo/time-off";
import type { FineView, VehicleView, World } from "./model";

/**
 * Who sees what in Fleet. HR (the fleet officer) and the General
 * manager see everything; a manager their own and their team's; an
 * employee only their own car and the fines and charges that fell while
 * THEY held a car (the driver at the time, never the car: a new holder
 * does not see an earlier holder's fines); the IT manager nothing.
 */
type S = Pick<DemoState, "role">;

export const isOffice = (role: string): boolean => role === "hr" ||
  role === "gm";

export const mayUseFleet = (role: string): boolean => role !== "it";

/** The fleet officer: the HR role in the demo (spec, limits). */
export const isOfficer = (role: string): boolean => role === "hr";

const sees = (d: DemoData, s: S, personId: string | null): boolean => {
  if (isOffice(s.role)) return true;
  if (personId === null) return false;
  if (s.role === "employee") return personId === personFor(d, s.role);
  return s.role === "manager" && canSee(d, s, personId);
};

export function seesFine(d: DemoData, s: S, f: FineView): boolean {
  return s.role !== "it" && sees(d, s, f.driverId);
}

export function seesVehicle(d: DemoData, s: S, v: VehicleView): boolean {
  if (s.role === "it") return false;
  if (isOffice(s.role)) return true;
  return sees(d, s, v.holder?.employeeId ?? null);
}

export const visibleVehicles = (d: DemoData, s: S, w: World)
  : VehicleView[] => w.vehicles.filter((v) => seesVehicle(d, s, v));

export const visibleFines = (d: DemoData, s: S, w: World): FineView[] =>
  w.fines.filter((f) => seesFine(d, s, f));

export interface ChargeView {
  charge: FleetCharge;
  driverId: string | null;
  vehicle: VehicleView;
}

/** Every toll and parking line with the driver at the time. */
export function chargeViews(d: DemoData, w: World): ChargeView[] {
  return d.fleet.charges.flatMap((c) => {
    const vehicle = w.vehicles.find((v) => v.id === c.vehicleId);
    if (vehicle === undefined) return [];
    return [{ charge: c, vehicle, driverId: d.fleet.driverAt(
      w.assignments, c.vehicleId, c.at)?.employeeId ?? null }];
  }).sort((a, b) => b.charge.at.localeCompare(a.charge.at));
}

export const visibleCharges = (d: DemoData, s: S, w: World)
  : ChargeView[] => s.role === "it" ? [] : chargeViews(d, w)
  .filter((c) => sees(d, s, c.driverId));
