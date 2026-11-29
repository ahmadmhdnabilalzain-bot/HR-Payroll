import { fils, type Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { World } from "./model";
import { chargeViews } from "./see";

/**
 * Cost per car and per driver. Fuel, service, repair and other lines
 * belong to the car; tolls, parking and fuel are also attributed to the
 * driver who held the car at the time (by date for fuel). A fine counts
 * as a company cost only once its payable is signed off; a fine still
 * open, or proposed for recovery, is shown as "open" and not as cost.
 * Lease rent is not in the totals (it is not a line in this module).
 */
const zero = fils(0n);
const sum = (xs: readonly Fils[]): Fils => fils(xs.reduce(
  (n, x) => n + x, 0n));

export interface CarCost {
  vehicleId: string;
  fuel: Fils;
  service: Fils;
  repair: Fils;
  other: Fils;
  tolls: Fils;
  parking: Fils;
  fines: Fils;
  /** Fines on the car not yet a company cost. */
  open: Fils;
  total: Fils;
}

export function carCosts(d: DemoData, w: World): CarCost[] {
  const ch = chargeViews(d, w);
  return w.vehicles.map((v) => {
    const by = (k: string): Fils => sum(w.costs.filter((c) =>
      c.vehicleId === v.id && c.kind === k).map((c) => c.amount));
    const tolls = sum(ch.filter((c) => c.vehicle.id === v.id &&
      c.charge.kind === "toll").map((c) => c.charge.amount));
    const parking = sum(ch.filter((c) => c.vehicle.id === v.id &&
      c.charge.kind === "parking").map((c) => c.charge.amount));
    const mine = w.fines.filter((f) => f.vehicle.id === v.id);
    const fines = sum(mine.filter((f) => f.status === "paid-by-company" ||
      f.payable?.state === "signed").map((f) => f.fine.amount));
    const open = sum(mine.filter((f) => f.status !== "closed" &&
      f.payable?.state !== "signed" && f.status !== "recovered")
      .map((f) => f.fine.amount));
    const parts = [by("fuel"), by("service"), by("repair"), by("other"),
      tolls, parking, fines];
    return { vehicleId: v.id, fuel: parts[0]!, service: parts[1]!,
      repair: parts[2]!, other: parts[3]!, tolls, parking, fines, open,
      total: sum(parts) };
  });
}

export interface DriverCost {
  employeeId: string;
  fuel: Fils;
  tolls: Fils;
  parking: Fils;
  fines: Fils;
  open: Fils;
  total: Fils;
}

/** Cost per driver, from the driver at the time of each line. */
export function driverCosts(d: DemoData, w: World): DriverCost[] {
  const ids = new Set<string>();
  const fuelOf = new Map<string, Fils[]>();
  for (const c of w.costs.filter((x) => x.kind === "fuel")) {
    const who = d.fleet.driverAt(w.assignments, c.vehicleId,
      `${c.on}T12:00`)?.employeeId;
    if (who === undefined) continue;
    ids.add(who);
    fuelOf.set(who, [...fuelOf.get(who) ?? [], c.amount]);
  }
  const ch = chargeViews(d, w).filter((c) => c.driverId !== null);
  const fn = w.fines.filter((f) => f.driverId !== null);
  ch.forEach((c) => ids.add(c.driverId!));
  fn.forEach((f) => ids.add(f.driverId!));
  return [...ids].sort().map((id): DriverCost => {
    const fuel = sum(fuelOf.get(id) ?? []);
    const tolls = sum(ch.filter((c) => c.driverId === id &&
      c.charge.kind === "toll").map((c) => c.charge.amount));
    const parking = sum(ch.filter((c) => c.driverId === id &&
      c.charge.kind === "parking").map((c) => c.charge.amount));
    const mine = fn.filter((f) => f.driverId === id);
    const fines = sum(mine.filter((f) => f.payable?.state === "signed")
      .map((f) => f.fine.amount));
    const open = sum(mine.filter((f) => f.status !== "closed" &&
      f.payable?.state !== "signed" && f.status !== "recovered")
      .map((f) => f.fine.amount));
    return { employeeId: id, fuel, tolls, parking, fines, open,
      total: sum([fuel, tolls, parking, fines]) };
  });
}

export const grand = (xs: readonly Fils[]): Fils => xs.length === 0
  ? zero : sum(xs);
