import { addDays, fils, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import type { DemoCompany } from "./types";
import type { ItemOwner } from "./wpf-signing";

/**
 * Fleet: company cars assigned to staff. FICTIONAL: invented makes,
 * plates, VINs, lessors and fuel cards. Dates are fixed against the demo
 * date (27 October 2026); no randomness. The car list, the assignments
 * and the driving licences live here; fines, charges and costs are in
 * wpg-fleet-lines.ts. The pure rules (who held a car at a moment, whether
 * a licence covers a day, when a service falls due) are here too, so the
 * app and the tests share one reading of them.
 *
 * Moments are local date-times as text ("2026-10-12T14:20"), compared as
 * text, so an interval is half open: [from, to).
 */

/** A local date-time: "YYYY-MM-DDTHH:MM". */
export type Moment = string;

export type VehicleStatus = "in-service" | "workshop" | "disposed";

export const VEHICLE_STATUS_TEXT: Record<VehicleStatus, string> = {
  "in-service": "In service", workshop: "In the workshop",
  disposed: "Disposed" };

export type PermittedUse = "business" | "business-and-private";

export const USE_TEXT: Record<PermittedUse, string> = {
  business: "Business use only",
  "business-and-private": "Business and private use" };

export interface Plate { emirate: string; code: string; number: string }

export type Ownership =
  | { kind: "company" }
  | { kind: "leased"; lessor: string; termEndsOn: string; monthly: Fils };

export interface FleetVehicle {
  id: string;
  plate: Plate;
  make: string;
  model: string;
  year: number;
  colour: string;
  vin: string;
  ownership: Ownership;
  /** The Mulkiya (registration card) end date. */
  registrationEndsOn: string;
  insurer: string;
  insuranceEndsOn: string;
  serviceMonths: number;
  serviceKm: number;
  lastServiceOn: string;
  lastServiceKm: number;
  odometerKm: number;
  odometerOn: string;
  /** Masked: the full card number is never held. */
  fuelCard: string;
  status: VehicleStatus;
  statusSince: string;
  /** The cost centre: a department id. */
  departmentId: string;
}

export const plateText = (p: Plate): string =>
  `${p.emirate} ${p.code} ${p.number}`;

export const vehicleName = (v: FleetVehicle): string =>
  `${v.make} ${v.model}`;

/* ---------------------------------------------------------------- *
 * Checklists and assignments
 * ---------------------------------------------------------------- */

export type Condition = "good" | "minor-marks" | "damage";

export const CONDITION_TEXT: Record<Condition, string> = {
  good: "Good, no marks", "minor-marks": "Minor marks noted",
  damage: "Damage noted" };

export const ACCESSORIES: readonly string[] = ["Spare wheel",
  "Warning triangle", "First aid kit", "Parking card", "Child seat"];

export interface Checklist {
  condition: Condition;
  note: string;
  /** Names of the photos: placeholders, no file is stored. */
  photos: string[];
  /** Fuel in quarters of a tank, 0 to 4. */
  fuelQuarters: number;
  keys: number;
  accessories: string[];
}

export interface FleetAssignment {
  id: string;
  vehicleId: string;
  employeeId: string;
  from: Moment;
  /** Null: held now. */
  to: Moment | null;
  use: PermittedUse;
  handover: Checklist;
  returned: Checklist | null;
}

const ALL_KIT = ["Spare wheel", "Warning triangle", "First aid kit"];

const sheet = (condition: Condition, fuel: number, photos: number,
  note = "", kit: string[] = ALL_KIT): Checklist => ({ condition, note,
  photos: Array.from({ length: photos }, (_, i) =>
    ["front.jpg", "rear.jpg", "left.jpg", "right.jpg", "dash.jpg"][i]!),
  fuelQuarters: fuel, keys: 2, accessories: kit });

const aed = (n: number): Fils => fils(BigInt(Math.round(n * 100)));
export { aed as fleetAed };

const day = (n: number): string => addDays(AS_OF, n);

const veh = (id: string, plate: Plate, make: string, model: string,
  year: number, colour: string, vin: string, ownership: Ownership,
  reg: number, ins: number, lastOn: string, lastKm: number, km: number,
  card: string, dept: string, status: VehicleStatus = "in-service",
  since = "2024-01-01"): FleetVehicle => ({ id, plate, make, model, year,
  colour, vin, ownership, registrationEndsOn: day(reg),
  insurer: "Al Waha Insurance (fictional)", insuranceEndsOn: day(ins),
  serviceMonths: 6, serviceKm: 10000, lastServiceOn: lastOn,
  lastServiceKm: lastKm, odometerKm: km, odometerOn: day(-2),
  fuelCard: card, status, statusSince: since, departmentId: dept });

const AD = (code: string, number: string): Plate =>
  ({ emirate: "Abu Dhabi", code, number });

const LEASE = (term: string, monthly: number): Ownership =>
  ({ kind: "leased", lessor: "Gulf Fleet Leasing (fictional)",
    termEndsOn: term, monthly: aed(monthly) });

/** Eight cars: seven on the road or in the workshop, one disposed. */
export const FLEET_VEHICLES: readonly FleetVehicle[] = [
  veh("veh-001", AD("12", "48213"), "Nimbus", "Aura", 2023, "White",
    "ZNB-A23-0001-48213", { kind: "company" }, 340, 340, "2026-07-02",
    21400, 27850, "FC-****-0412", "dept-exec"),
  veh("veh-002", AD("7", "30571"), "Vista", "Terra", 2022, "Grey",
    "ZVT-T22-0002-30571", LEASE("2027-03-31", 3200), 96, 60,
    "2026-08-14", 40100, 45260, "FC-****-0587", "dept-corp"),
  veh("veh-003", AD("12", "61794"), "Nimbus", "Aura", 2021, "Silver",
    "ZNB-A21-0003-61794", { kind: "company" }, 21, 160, "2026-04-20",
    62000, 71840, "FC-****-0633", "dept-ops"),
  veh("veh-004", AD("5", "22046"), "Orbit", "Cargo van", 2020, "White",
    "ZOC-V20-0004-22046", { kind: "company" }, 140, 9, "2026-05-30",
    88500, 96120, "FC-****-0719", "dept-ops"),
  veh("veh-005", AD("12", "70388"), "Vista", "Terra", 2024, "Black",
    "ZVT-T24-0005-70388", LEASE("2028-07-31", 3450), 250, 75,
    "2026-09-01", 15200, 19980, "FC-****-0802", "dept-ops"),
  veh("veh-006", AD("9", "15927"), "Zephyr", "Compact", 2019, "Blue",
    "ZZC-H19-0006-15927", { kind: "company" }, -12, 120, "2026-02-18",
    97400, 109260, "FC-****-0856", "dept-ops", "workshop", "2026-10-20"),
  veh("veh-007", AD("7", "84410"), "Vista", "Terra", 2023, "Grey",
    "ZVT-T23-0007-84410", { kind: "company" }, 45, 400, "2026-09-22",
    33800, 35100, "FC-****-0914", "dept-corp"),
  veh("veh-008", AD("3", "09175"), "Zephyr", "Compact", 2016, "Red",
    "ZZC-H16-0008-09175", { kind: "company" }, -60, -60, "2025-11-03",
    141000, 148700, "FC-****-0271", "dept-retail", "disposed",
    "2026-08-30"),
];

/** Who held which car, and when (all overnight gaps are real gaps). */
export const FLEET_ASSIGNMENTS: readonly FleetAssignment[] = [
  { id: "asg-001", vehicleId: "veh-001", employeeId: "emp-001",
    from: "2023-02-01T10:00", to: null, use: "business-and-private",
    handover: sheet("good", 4, 4), returned: null },
  { id: "asg-002", vehicleId: "veh-002", employeeId: "emp-011",
    from: "2025-09-25T11:00", to: null, use: "business-and-private",
    handover: sheet("good", 3, 4), returned: null },
  { id: "asg-003", vehicleId: "veh-003", employeeId: "emp-018",
    from: "2026-01-12T09:00", to: "2026-06-01T16:30", use: "business",
    handover: sheet("good", 4, 4), returned: sheet("minor-marks", 2, 4,
      "Small scratch on the rear bumper, noted at return.") },
  { id: "asg-004", vehicleId: "veh-003", employeeId: "emp-017",
    from: "2026-06-02T09:15", to: null, use: "business",
    handover: sheet("minor-marks", 3, 4, "Rear bumper scratch as noted."),
    returned: null },
  { id: "asg-005", vehicleId: "veh-004", employeeId: "emp-012",
    from: "2024-05-01T08:00", to: "2026-03-02T17:00", use: "business",
    handover: sheet("good", 4, 3), returned: sheet("good", 1, 3) },
  { id: "asg-006", vehicleId: "veh-004", employeeId: "emp-020",
    from: "2026-03-03T08:30", to: null, use: "business",
    handover: sheet("good", 4, 3), returned: null },
  { id: "asg-007", vehicleId: "veh-005", employeeId: "emp-016",
    from: "2024-08-01T09:00", to: null, use: "business-and-private",
    handover: sheet("good", 4, 4), returned: null },
  { id: "asg-008", vehicleId: "veh-006", employeeId: "emp-018",
    from: "2026-06-05T08:00", to: "2026-10-19T17:00", use: "business",
    handover: sheet("good", 3, 4), returned: sheet("damage", 2, 5,
      "Gearbox noise reported; sent to the workshop.") },
  { id: "asg-009", vehicleId: "veh-007", employeeId: "emp-015",
    from: "2025-03-01T09:00", to: "2026-09-30T17:00",
    use: "business-and-private", handover: sheet("good", 4, 4),
    returned: sheet("good", 3, 4) },
  { id: "asg-010", vehicleId: "veh-008", employeeId: "emp-004",
    from: "2022-06-01T09:00", to: "2026-08-30T12:00", use: "business",
    handover: sheet("good", 4, 3), returned: sheet("minor-marks", 1, 4,
      "Sold at auction; marks as listed.") },
];

/* ---------------------------------------------------------------- *
 * Driving licences (kept in fleet data; see the spec, limits)
 * ---------------------------------------------------------------- */

export interface DrivingLicence {
  employeeId: string;
  /** Masked: the full number is never held. */
  numberMasked: string;
  klass: string;
  expiresOn: string;
}

const lic = (employeeId: string, n: number, expires: number)
  : DrivingLicence => ({ employeeId, numberMasked:
  `DL-****${String(n * 37 % 100).padStart(2, "0")}`,
  klass: "Light vehicle", expiresOn: day(expires) });

/** Everyone who drives or may drive; staff not listed have none on file. */
export const DRIVING_LICENCES: readonly DrivingLicence[] = [
  lic("emp-001", 1, 900), lic("emp-003", 3, 500), lic("emp-004", 4, 260),
  lic("emp-011", 11, 420), lic("emp-012", 12, 380), lic("emp-013", 13, 700),
  lic("emp-015", 15, 150), lic("emp-016", 16, 610), lic("emp-017", 17, 310),
  lic("emp-018", 18, -5), lic("emp-020", 20, 40), lic("emp-021", 21, 200),
  lic("emp-022", 22, 520), lic("emp-024", 24, 330), lic("emp-026", 26, 90),
  lic("emp-027", 27, 440), lic("emp-029", 29, 270),
];

export type LicenceState = "valid" | "ended" | "none";

/** Does the licence on file cover the day (its last day counts)? */
export function licenceState(l: DrivingLicence | null | undefined,
  onDate: string): LicenceState {
  if (l === null || l === undefined) return "none";
  return l.expiresOn >= onDate.slice(0, 10) ? "valid" : "ended";
}

export const licenceOf = (
  list: readonly DrivingLicence[], employeeId: string,
): DrivingLicence | null => list.find((x) => x.employeeId === employeeId) ??
  null;

/* ---------------------------------------------------------------- *
 * Pure rules
 * ---------------------------------------------------------------- */

/**
 * The assignment holding a car at a moment: `from` counts, `to` does
 * not. No assignment (a gap, the workshop, before the first holder)
 * returns null: "no driver on record", never a guess.
 */
export function driverAt(list: readonly FleetAssignment[],
  vehicleId: string, at: Moment): FleetAssignment | null {
  return list.find((a) => a.vehicleId === vehicleId && a.from <= at &&
    (a.to === null || at < a.to)) ?? null;
}

/** The open assignment of a car (held now), if any. */
export const heldNow = (list: readonly FleetAssignment[],
  vehicleId: string): FleetAssignment | null =>
  list.find((a) => a.vehicleId === vehicleId && a.to === null) ?? null;

/** The car a person holds now, if any. */
export const carOf = (list: readonly FleetAssignment[],
  employeeId: string): FleetAssignment | null =>
  list.find((a) => a.employeeId === employeeId && a.to === null) ?? null;

const DIM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** The same day number `n` months later, clamped to the month's end. */
const addMonths = (iso: string, n: number): string => {
  const m = Number(iso.slice(5, 7)) - 1 + n;
  const year = Number(iso.slice(0, 4)) + Math.floor(m / 12);
  const mo = m % 12;
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const last = mo === 1 && leap ? 29 : DIM[mo]!;
  const d = Math.min(Number(iso.slice(8, 10)), last);
  return `${year}-${String(mo + 1).padStart(2, "0")}-${
    String(d).padStart(2, "0")}`;
};

export interface ServiceDue {
  dueOn: string;
  dueKm: number;
  kmLeft: number;
}

/** The next service: after the months or the km since the last one. */
export function serviceDue(v: Pick<FleetVehicle, "serviceMonths" |
  "serviceKm" | "lastServiceOn" | "lastServiceKm" | "odometerKm">)
  : ServiceDue {
  const dueKm = v.lastServiceKm + v.serviceKm;
  return { dueOn: addMonths(v.lastServiceOn, v.serviceMonths), dueKm,
    kmLeft: dueKm - v.odometerKm };
}

export type AssignRefusal = "licence-none" | "licence-ended" |
  "not-in-service" | "already-held" | "person-has-car";

export const REFUSAL_TEXT: Record<AssignRefusal, string> = {
  "licence-none": "No driving licence on file for this person.",
  "licence-ended": "The driving licence on file has ended.",
  "not-in-service": "The car is not in service.",
  "already-held": "The car is held by someone: take it back first.",
  "person-has-car": "This person already holds a car." };

/**
 * May a car be given to a person on a day? Null when yes, else why not.
 * The one reading of the rule: the screen and the derivation both call it.
 */
export interface AssignCheck {
  status: VehicleStatus;
  holder: FleetAssignment | null;
  personCar: FleetAssignment | null;
  licence: DrivingLicence | null;
  on: string;
}

export function assignRefusal(args: AssignCheck): AssignRefusal | null {
  if (args.status !== "in-service") return "not-in-service";
  if (args.holder !== null) return "already-held";
  if (args.personCar !== null) return "person-has-car";
  const st = licenceState(args.licence, args.on);
  return st === "valid" ? null : st === "none" ? "licence-none"
    : "licence-ended";
}

/** Who owns each fleet item on the item page (the fleet officer). */
export const FLEET_ITEM_OWNERS: readonly ItemOwner[] = [
  { item: "vehicle-papers", label: "Vehicle registration or insurance " +
    "near expiry", owner: "hr-officer", informed: ["gm"], slaDays: 5 },
  { item: "vehicle", label: "Company car", owner: "hr-officer",
    informed: ["gm"], slaDays: 5 },
  { item: "vehicle-fine", label: "Traffic fine", owner: "hr-officer",
    informed: ["line-manager"], slaDays: 3 },
  { item: "fleet-reminder", label: "Fleet reminder", owner: "hr-officer",
    informed: [], slaDays: 5 },
];

/** The people who may be given a car on a day (licence valid). */
export const mayDrive = (c: DemoCompany, on: string): string[] =>
  c.employees.filter((e) => (e.leavingDate === null || e.leavingDate > on)
    && licenceState(licenceOf(DRIVING_LICENCES, e.id), on) === "valid")
    .map((e) => e.id);
