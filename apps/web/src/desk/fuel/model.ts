import { fils, type Fils } from "@payroll/engine";
import { world, type World } from "../../fleet/model";
import type { FleetVehicle } from "../../demo/data/fleet-types";
import { daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";
import { FUEL_FILLS, type FuelFill } from "../data";
import { deskOn } from "../flags";
import { entriesOf, lastEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";

export { IDEA };

/** Fuel cost belongs to HR and the General manager, as in the fleet. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/** A second fill this close to the last one is shown (days). */
export const TWO_FILLS_DAYS = 2;

/** Fuel reads the fleet's cars and the people who held them, so it is
 * on only while the fleet module is on for the tenant. */
export const fleetOn = (): boolean => deskOn("fleet");

export type Reason = "no-driver" | "workshop" | "second-fill";

export const REASON_WORD: Record<Reason, string> = {
  "no-driver": "The car had no driver on record that day",
  workshop: "The car was in the workshop",
  "second-fill": "A second fill within two days of the last" };

export interface Fill {
  fill: FuelFill;
  vehicle: FleetVehicle;
  carName: string;
  driverId: string | null;
  amount: Fils;
  reasons: Reason[];
  /** Looked at and found fine, or asked about (a task), or neither. */
  state: "to-look-at" | "fine" | "asked" | "clear";
  taskId: string | null;
}

export interface TieOut {
  vehicleId: string;
  carName: string;
  detail: Fils;
  statement: Fils;
  equal: boolean;
}

export interface Picture {
  fills: Fill[];
  tie: TieOut[];
}

const month = (c: DeskCtx): string => c.asOf.slice(0, 7);

/** The statement lines the fleet list holds for the month, per car. */
function statementOf(w: World, ym: string, vehicleId: string): Fils {
  return fils(w.costs.filter((x) => x.kind === "fuel" &&
    x.vehicleId === vehicleId && x.on.startsWith(ym))
    .reduce((n, x) => n + BigInt(x.amount), 0n));
}

/**
 * The month's fills against two plain rules: a fill for a car nobody
 * held (or that was in the workshop) that day, and a second fill within
 * two days of the last. A flag is something to look at, never a
 * finding about a person; a person marks it fine or asks. Nothing here
 * is added to a fleet cost (the detail only adds up to the statement
 * line the fleet already holds, and `tie` shows that it does).
 */
export function picture(c: DeskCtx, s: DeskSlice): Picture {
  if (!fleetOn()) return { fills: [], tie: [] };
  const w = world(c.d, c.s);
  const ym = month(c);
  const mine = FUEL_FILLS.filter((f) => f.on.startsWith(ym) &&
    f.on <= c.asOf);
  const fine = entriesOf(s, IDEA, "fuel-ok");
  const fills = mine.map((fill): Fill => {
    const vehicle = w.vehicles.find((v) => v.id === fill.vehicleId)!;
    const holder = c.d.fleet.driverAt(w.assignments, fill.vehicleId,
      `${fill.on}T12:00`);
    const before = mine.filter((x) => x.vehicleId === fill.vehicleId &&
      x.on < fill.on).map((x) => x.on).sort().at(-1);
    const reasons: Reason[] = [];
    if (holder === null) reasons.push("no-driver");
    if (vehicle.status === "workshop" && vehicle.statusSince <= fill.on) {
      reasons.push("workshop");
    }
    if (before !== undefined &&
      daysBetweenIso(before, fill.on) <= TWO_FILLS_DAYS) {
      reasons.push("second-fill");
    }
    const ask = lastEntry(s, IDEA, "fuel-ask", fill.id);
    const ok = fine.some((e) => e.ref === fill.id);
    return { fill, vehicle, carName: c.d.fleet.vehicleName(vehicle) +
      ` (${c.d.fleet.plateText(vehicle.plate)})`,
    driverId: holder?.employeeId ?? null, amount: fils(BigInt(fill.amount)),
    reasons, taskId: ask === null ? null : String(ask.data["taskId"]),
    state: reasons.length === 0 ? "clear" : ok ? "fine"
      : ask !== null ? "asked" : "to-look-at" };
  }).sort((a, b) => b.fill.on.localeCompare(a.fill.on) ||
    a.fill.id.localeCompare(b.fill.id));
  const cars = [...new Set(mine.map((f) => f.vehicleId))].sort();
  const tie = cars.map((id): TieOut => {
    const detail = fils(mine.filter((f) => f.vehicleId === id)
      .reduce((n, f) => n + BigInt(f.amount), 0n));
    const statement = statementOf(w, ym, id);
    const v = w.vehicles.find((x) => x.id === id)!;
    return { vehicleId: id, carName: c.d.fleet.vehicleName(v), detail,
      statement, equal: detail === statement };
  });
  return { fills, tie };
}

export const flagged = (p: Picture): Fill[] => p.fills.filter((x) =>
  x.reasons.length > 0);

/** The question put to the driver (or HR when no one held the car). */
export function askTask(f: Fill, today: string, day: (iso: string) => string)
  : { title: string; dueDate: string; note: string } {
  const why = f.reasons.map((r) => REASON_WORD[r]).join("; ");
  return { title: `Fuel fill on ${day(f.fill.on)}: ${f.carName}`,
    dueDate: today,
    note: `The fuel card shows a fill for ${f.carName} on ` +
      `${day(f.fill.on)}. ${why}. Please say what it was for. This is ` +
      "a question, not a finding." };
}
