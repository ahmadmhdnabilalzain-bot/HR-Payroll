import { addDays, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { fleetAed, type Moment } from "./wpg-fleet";
import { landmark, placeArea } from "./workforce";

/**
 * Fleet: the lines against a car. FICTIONAL notices and amounts, seeded
 * around the demo date (27 October 2026). A fine's due date and discount
 * end date are DATA as printed on the notice, never worked out from a
 * rule in code (the discount windows are not verified from a primary
 * source; see docs/specs/2026-11-29-fleet.md). The driver is not stored:
 * it is found from the fine's moment (driverAt in wpg-fleet.ts).
 */

export type FineSeedStatus = "new" | "closed";

export interface FleetFine {
  id: string;
  vehicleId: string;
  /** The notice number (invented). */
  number: string;
  at: Moment;
  place: string;
  offence: string;
  authority: string;
  amount: Fils;
  /** Black points as printed on the notice. */
  points: number;
  /** The day the notice reached the bank. */
  receivedOn: string;
  dueOn: string;
  /** Last day of the early-payment window on the notice, or null. */
  discountEndsOn: string | null;
  status: FineSeedStatus;
}

const day = (n: number): string => addDays(AS_OF, n);
const ADP = "Abu Dhabi Police";

/** A place that names the tenant's own site is given as a function, so
 * it is read when shown. */
type Where = string | (() => string);
const lazyPlace = <T extends { place: string }>(o: Omit<T, "place">,
  place: Where): T => typeof place === "string"
  ? { ...o, place } as T
  : Object.defineProperty({ ...o }, "place", { enumerable: true,
    get: place }) as T;

const fine = (n: number, vehicleId: string, at: Moment, place: Where,
  offence: string, amount: number, points: number, receivedAgo: number,
  discountIn: number | null, status: FineSeedStatus = "new"): FleetFine =>
  lazyPlace<FleetFine>({ id: `fine-${String(n).padStart(3, "0")}`,
    vehicleId,
    number: `ADP-26-${String(41800 + n * 37).padStart(7, "0")}`, at,
    offence, authority: ADP, amount: fleetAed(amount), points,
    receivedOn: day(-receivedAgo), dueOn: day(60 - receivedAgo),
    discountEndsOn: discountIn === null ? null : day(discountIn), status },
  place);

export const FLEET_FINES: readonly FleetFine[] = [
  fine(1, "veh-003", "2026-10-12T14:20", "Sheikh Zayed Bridge",
    "Exceeding the speed limit", 600, 4, 13, 9),
  fine(2, "veh-003", "2026-05-28T10:05", () => `${landmark()} Road`,
    "Parking in a prohibited place", 300, 0, 140, null, "closed"),
  fine(3, "veh-003", "2026-06-01T22:10", "Mussafah Industrial",
    "Not keeping a safe distance", 400, 4, 7, 18),
  fine(4, "veh-002", "2026-10-18T18:42", "Al Khaleej Al Arabi Street",
    "Exceeding the speed limit", 700, 4, 8, 14),
  fine(5, "veh-004", "2026-10-20T11:15", () => placeArea("br-khalidiya"),
    "Parking in a prohibited place", 300, 0, 5, 20),
  fine(6, "veh-004", "2026-10-25T09:30", "Hamdan Street",
    "Stopping on the hard shoulder", 400, 0, 1, 25),
  fine(7, "veh-005", "2026-09-14T09:10", "Sheikh Khalifa Highway",
    "Exceeding the speed limit", 500, 4, 41, 2),
  fine(8, "veh-006", "2026-10-15T13:55", "Al Dhafra Road",
    "Using a phone while driving", 800, 4, 11, 12),
  fine(9, "veh-007", "2026-08-09T20:30", "Yas Island",
    "Exceeding the speed limit", 600, 4, 75, null),
  fine(10, "veh-008", "2026-06-20T08:20",
    () => `${placeArea("br-al-ain")} Road`,
    "Crossing a red light", 800, 4, 130, null, "closed"),
];

export type ChargeKind = "toll" | "parking";

export interface FleetCharge {
  id: string;
  vehicleId: string;
  at: Moment;
  kind: ChargeKind;
  /** Salik, Darb or the parking operator. */
  operator: string;
  place: string;
  amount: Fils;
}

let n = 0;
const chg = (vehicleId: string, at: Moment, kind: ChargeKind,
  operator: string, place: Where, amount: number): FleetCharge =>
  lazyPlace<FleetCharge>({ id: `chg-${String(++n).padStart(3, "0")}`,
    vehicleId, at, kind, operator, amount: fleetAed(amount) }, place);

export const FLEET_CHARGES: readonly FleetCharge[] = [
  chg("veh-001", "2026-10-04T08:12", "toll", "Salik", "Al Garhoud", 4),
  chg("veh-001", "2026-10-04T17:40", "toll", "Salik", "Al Maktoum", 4),
  chg("veh-001", "2026-10-11T09:05", "toll", "Darb", "Sheikh Zayed Bridge",
    4),
  chg("veh-001", "2026-10-18T07:55", "toll", "Darb", "Sheikh Khalifa Bridge",
    4),
  chg("veh-002", "2026-10-07T10:20", "toll", "Salik", "Jebel Ali", 4),
  chg("veh-002", "2026-10-07T16:48", "toll", "Salik", "Al Safa", 4),
  chg("veh-002", "2026-10-21T08:30", "toll", "Darb", "Sheikh Zayed Bridge",
    4),
  chg("veh-003", "2026-10-06T08:02", "toll", "Darb", "Sheikh Khalifa Bridge",
    4),
  chg("veh-003", "2026-10-13T08:10", "toll", "Darb", "Sheikh Khalifa Bridge",
    4),
  chg("veh-003", "2026-10-22T12:35", "parking", "City parking",
    "Hamdan Street", 12),
  chg("veh-004", "2026-10-14T10:15", "parking", "City parking",
    () => placeArea("br-khalidiya"), 8),
  chg("veh-004", "2026-10-19T14:00", "parking", "City parking",
    () => placeArea("br-khalidiya"), 8),
  chg("veh-005", "2026-10-09T09:40", "toll", "Darb", "Sheikh Zayed Bridge",
    4),
  chg("veh-005", "2026-10-16T09:35", "parking", "City parking",
    "Al Maryah Island", 16),
  chg("veh-006", "2026-10-08T11:00", "toll", "Salik", "Al Barsha", 4),
];

export type CostKind = "fuel" | "service" | "repair" | "other";

export const COST_KIND_TEXT: Record<CostKind, string> = { fuel: "Fuel",
  service: "Service", repair: "Repair", other: "Other" };

export interface FleetCost {
  id: string;
  vehicleId: string;
  on: string;
  kind: CostKind;
  amount: Fils;
  note: string;
}

let m = 0;
const cost = (vehicleId: string, on: string, kind: CostKind,
  amount: number, note: string): FleetCost => ({ id: `cost-${String(++m)
  .padStart(3, "0")}`, vehicleId, on, kind, amount: fleetAed(amount),
  note });

const fuel = (v: string, month: string, amount: number): FleetCost =>
  cost(v, `${month}-28`, "fuel", amount, "Fuel card statement");

export const FLEET_COSTS: readonly FleetCost[] = [
  ...["veh-001", "veh-002", "veh-003", "veh-004", "veh-005"].flatMap(
    (v, i) => ["2026-08", "2026-09"].map((mo, j) =>
      fuel(v, mo, 380 + i * 55 + j * 30))),
  fuel("veh-006", "2026-09", 410), fuel("veh-007", "2026-09", 220),
  fuel("veh-001", "2026-10", 395), fuel("veh-002", "2026-10", 470),
  fuel("veh-003", "2026-10", 430), fuel("veh-004", "2026-10", 515),
  fuel("veh-005", "2026-10", 365), fuel("veh-006", "2026-10", 150),
  cost("veh-001", "2026-07-02", "service", 1280, "6-month service"),
  cost("veh-002", "2026-08-14", "service", 1650, "6-month service"),
  cost("veh-003", "2026-04-20", "service", 1450, "6-month service"),
  cost("veh-004", "2026-05-30", "service", 1720, "6-month service"),
  cost("veh-005", "2026-09-01", "service", 1190, "First service"),
  cost("veh-006", "2026-10-20", "repair", 2300, "Gearbox check, in the " +
    "workshop"),
  cost("veh-007", "2026-09-22", "service", 1340, "6-month service"),
  cost("veh-003", "2026-06-02", "other", 180, "Plate and sticker renewal"),
];
