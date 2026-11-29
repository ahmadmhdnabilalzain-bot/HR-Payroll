/**
 * Seed data for the second batch of the daily-work desk
 * (apps/web/src/desk). FICTIONAL, for the demo only. Every list is the
 * company's own entry (the wording of a short training, the units a plan
 * granted, a vendor's agreed hours), never a rule of law and never a
 * figure the product worked out. Imported by its own path
 * (`@payroll/demo-data/desk-more`), not by the barrel.
 */

/** A company system the company owns and a leaver must lose. */
export interface AccessSystem {
  id: string;
  name: string;
  /** Who normally closes it, in role words. */
  owner: string;
}

/** Company-owned systems only: no personal account is named here. */
export const ACCESS_SYSTEMS: readonly AccessSystem[] = [
  { id: "mail", name: "Company email and calendar", owner: "IT" },
  { id: "files", name: "Shared drive and documents", owner: "IT" },
  { id: "vpn", name: "Remote access (VPN)", owner: "IT" },
  { id: "apps", name: "Business applications, including this one",
    owner: "IT" },
  { id: "customers", name: "Customer records", owner: "Line manager" },
  { id: "badge", name: "Door badge and car park", owner: "HR" },
  { id: "cards", name: "Company cards and fuel card", owner: "HR" },
];

/** A short training the company wrote, to be read and confirmed. */
export interface MicroTraining {
  id: string;
  title: string;
  /** Minutes it takes to read. */
  minutes: number;
  /** The company's own words, English only: a translation needs a
   * native review before it is used. */
  points: readonly string[];
}

export const MICRO_TRAININGS: readonly MicroTraining[] = [
  { id: "lifting", title: "Lifting and carrying", minutes: 2,
    points: ["Look at the load first. If it is too heavy or awkward, " +
      "ask for help or a trolley.",
    "Keep the load close, bend the knees, and keep the back straight.",
    "Turn with your feet, not your waist, and put it down slowly."] },
  { id: "slips", title: "Slips and trips", minutes: 2,
    points: ["Report a spill or a loose cable now, and stay by it " +
      "until someone has it in hand.",
    "Keep walkways and stairs clear of boxes and bags.",
    "Wipe wet shoes at the door in wet weather."] },
  { id: "exits", title: "Fire exits and assembly point", minutes: 3,
    points: ["Find the two nearest exits to your desk and walk to them " +
      "once.",
    "Never prop a fire door open or block the way out.",
    "On the alarm, leave by the nearest exit and go to the assembly " +
      "point. Do not go back for belongings."] },
  { id: "screens", title: "Working at a screen", minutes: 2,
    points: ["Set the top of the screen at eye level, an arm's length " +
      "away.",
    "Look away from the screen for a short while every half hour.",
    "Stand and walk for a few minutes every hour."] },
];

/** A plan of units the company granted, with a price typed by finance. */
export interface SharePlan {
  id: string;
  name: string;
  /** Price of one unit in fils, as entered. The page works out no
   * valuation of its own. */
  unitPrice: number;
  priceOn: string;
  priceBy: string;
  /** Linear vesting over this many months, after the cliff. */
  vestMonths: number;
  cliffMonths: number;
  /** An annual pool the finance team entered, shared by units held
   * (fils), with the year it is for. Null: no pool entered. */
  pool: { year: number; amount: number; enteredOn: string } | null;
}

export interface ShareGrant {
  planId: string;
  employeeId: string;
  units: number;
  grantedOn: string;
}

export const SHARE_PLANS: readonly SharePlan[] = [
  { id: "ltip", name: "Long-term incentive units", unitPrice: 12_000,
    priceOn: "2026-09-30", priceBy: "Finance team", vestMonths: 48,
    cliffMonths: 12, pool: { year: 2026, amount: 24_000_000,
      enteredOn: "2026-10-15" } },
];

export const SHARE_GRANTS: readonly ShareGrant[] = [
  { planId: "ltip", employeeId: "emp-001", units: 600,
    grantedOn: "2024-01-01" },
  { planId: "ltip", employeeId: "emp-011", units: 300,
    grantedOn: "2024-07-01" },
  { planId: "ltip", employeeId: "emp-026", units: 300,
    grantedOn: "2025-01-01" },
  { planId: "ltip", employeeId: "emp-021", units: 200,
    grantedOn: "2025-07-01" },
  { planId: "ltip", employeeId: "emp-016", units: 150,
    grantedOn: "2025-10-01" },
];

/** A contractor company whose people work on the premises. */
export interface Vendor {
  id: string;
  name: string;
  service: string;
  agreementRef: string;
  /** People the agreement says are on site each working day. */
  people: number;
  hoursEach: number;
  /** The agreed hourly rate, fils. */
  rate: number;
  /** The share of agreed hours that must be covered, in 100. */
  slaPercent: number;
  /** The code a scan at the door would read this month. */
  code: string;
}

export const VENDORS: readonly Vendor[] = [
  { id: "vnd-clean", name: "Brightline Facilities (fictional)",
    service: "Cleaning at the head office", agreementRef: "AGR-2026-021",
    people: 6, hoursEach: 8, rate: 3_500, slaPercent: 95,
    code: "VND-CLEAN-2026-10" },
  { id: "vnd-guard", name: "Sentinel Security (fictional)",
    service: "Reception and guarding", agreementRef: "AGR-2026-009",
    people: 4, hoursEach: 12, rate: 4_200, slaPercent: 98,
    code: "VND-GUARD-2026-10" },
];

/** Days a vendor was short, as counted at the door: the people who
 * checked in and the hours they covered. A day not listed was full. */
export interface VendorShort {
  vendorId: string;
  date: string;
  people: number;
  hours: number;
}

export const VENDOR_SHORT_DAYS: readonly VendorShort[] = [
  { vendorId: "vnd-clean", date: "2026-10-08", people: 5, hours: 40 },
  { vendorId: "vnd-clean", date: "2026-10-14", people: 4, hours: 32 },
  { vendorId: "vnd-clean", date: "2026-10-21", people: 6, hours: 44 },
  { vendorId: "vnd-guard", date: "2026-10-05", people: 3, hours: 36 },
  { vendorId: "vnd-guard", date: "2026-10-06", people: 3, hours: 36 },
  { vendorId: "vnd-guard", date: "2026-10-12", people: 3, hours: 36 },
  { vendorId: "vnd-guard", date: "2026-10-19", people: 2, hours: 24 },
  { vendorId: "vnd-guard", date: "2026-10-20", people: 3, hours: 36 },
  { vendorId: "vnd-guard", date: "2026-10-26", people: 3, hours: 36 },
];

/**
 * Day-level lines behind each car's October fuel-card statement line in
 * the fleet list. Each car's fills add up exactly to its statement line
 * (a test holds that), so no fleet total moves. The fleet keeps one
 * line a month; these are the sample detail a card statement would give.
 */
export interface FuelFill {
  id: string;
  vehicleId: string;
  on: string;
  /** Fils. */
  amount: number;
}

export const FUEL_FILLS: readonly FuelFill[] = [
  { id: "fill-1", vehicleId: "veh-001", on: "2026-10-05", amount: 19_500 },
  { id: "fill-2", vehicleId: "veh-001", on: "2026-10-19", amount: 20_000 },
  { id: "fill-3", vehicleId: "veh-002", on: "2026-10-08", amount: 23_500 },
  { id: "fill-4", vehicleId: "veh-002", on: "2026-10-22", amount: 23_500 },
  { id: "fill-5", vehicleId: "veh-003", on: "2026-10-06", amount: 21_000 },
  { id: "fill-6", vehicleId: "veh-003", on: "2026-10-07", amount: 22_000 },
  { id: "fill-7", vehicleId: "veh-004", on: "2026-10-06", amount: 26_000 },
  { id: "fill-8", vehicleId: "veh-004", on: "2026-10-20", amount: 25_500 },
  { id: "fill-9", vehicleId: "veh-005", on: "2026-10-13", amount: 18_000 },
  { id: "fill-10", vehicleId: "veh-005", on: "2026-10-26",
    amount: 18_500 },
  { id: "fill-11", vehicleId: "veh-006", on: "2026-10-12", amount: 8_000 },
  { id: "fill-12", vehicleId: "veh-006", on: "2026-10-22", amount: 7_000 },
];

/** The annual bonus pool the finance team entered (a draft starts here;
 * a draft never changes it). Fils. */
export const BONUS_POOL = { id: "pool-2026", name: "Annual bonus pool 2026",
  amount: 40_000_000, enteredBy: "Finance team", enteredOn: "2026-10-15" };
