import { fils, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { timeParamsOn } from "./shifts-core";
import type { DemoCompany } from "./types";
import { ACCESS_ROLES, accessUsers } from "./wp9";
import { jobLabel, placeArea, placeLabel } from "./workforce";

/**
 * Data the intelligence and operations pack owns (docs/specs/
 * 2026-11-29-intel-ops.md). FICTIONAL and deterministic. Everything here
 * is a separate dataset: nothing is added to the payroll roster, to
 * headcount or to the run, and no shared random stream is used, so the
 * headline figures cannot move. The rules and screens live in the web
 * app (apps/web/src/intel/ops).
 */

/* ------------------------------ clash rules ---------------------- */

/** A public-holiday date the company entered, with where it read it. */
export interface OpsHoliday { id: string; date: string; name: string;
  source: string }

/**
 * Seed entries: only what a research note read as a headline (register
 * L06: the list itself is NOT FOUND, the company enters its own dates).
 */
export const OPS_HOLIDAYS: readonly OpsHoliday[] = [
  { id: "hol-1", date: "2026-12-02", name: "Official holiday, private " +
    "sector", source: "MOHRE news headline of 13 Nov 2026 (body text not " +
    "read)" },
  { id: "hol-2", date: "2026-12-03", name: "Official holiday, private " +
    "sector", source: "MOHRE news headline of 13 Nov 2026 (body text not " +
    "read)" },
];

/** The Ramadan cut in minutes, read from the engine's time pack. */
export const opsRamadanCut = (date: string): number =>
  timeParamsOn(date).ramadanReductionMinutes.v;

/* ------------------------------ sites ---------------------------- */

export interface OpsSite { id: string; name: string }
export const OPS_SITES: readonly OpsSite[] = [
  { id: "hq-abu-dhabi", get name() { return placeLabel(this.id); } },
  { id: "br-khalidiya", get name() { return placeLabel(this.id); } },
  { id: "br-al-ain", get name() { return placeLabel(this.id); } },
];

/* --------------------------- access holders ---------------------- */

export interface OpsAccessHolder { employeeId: string; roleIds: string[] }
export interface OpsAccessRole { id: string; label: string }

/** The roles that carry admin rights (they matter for a single holder). */
export const OPS_ACCESS_ROLES: readonly OpsAccessRole[] = ACCESS_ROLES
  .filter((r) => r.admin).map((r) => ({ id: r.id, label: r.label }));

/** Who holds which system role (the access list, admin roles first). */
export const opsAccessHolders = (c: DemoCompany): OpsAccessHolder[] =>
  accessUsers(c).map((u) => ({ employeeId: u.employeeId,
    roleIds: u.roleIds }));

/* --------------------------- time to productivity ---------------- */

/** One past hire's onboarding record: days from the start date. */
export interface OpsPastHire { id: string; departmentId: string;
  startedOn: string; firstTask: number; fiveTasks: number;
  firstGoal: number; training: number; checklist: number }

export const OPS_PAST_HIRES: readonly OpsPastHire[] = [
  { id: "ph-01", departmentId: "dept-retail", startedOn: "2024-02-05",
    firstTask: 3, fiveTasks: 18, firstGoal: 12, training: 20,
    checklist: 24 },
  { id: "ph-02", departmentId: "dept-retail", startedOn: "2024-09-02",
    firstTask: 2, fiveTasks: 15, firstGoal: 10, training: 17,
    checklist: 21 },
  { id: "ph-03", departmentId: "dept-retail", startedOn: "2025-03-10",
    firstTask: 4, fiveTasks: 21, firstGoal: 14, training: 22,
    checklist: 28 },
  { id: "ph-04", departmentId: "dept-retail", startedOn: "2025-06-23",
    firstTask: 3, fiveTasks: 17, firstGoal: 11, training: 19,
    checklist: 23 },
  { id: "ph-05", departmentId: "dept-ops", startedOn: "2024-01-15",
    firstTask: 2, fiveTasks: 12, firstGoal: 9, training: 16,
    checklist: 19 },
  { id: "ph-06", departmentId: "dept-ops", startedOn: "2025-05-12",
    firstTask: 3, fiveTasks: 14, firstGoal: 11, training: 18,
    checklist: 22 },
  { id: "ph-07", departmentId: "dept-credit", startedOn: "2024-04-08",
    firstTask: 5, fiveTasks: 25, firstGoal: 15, training: 24,
    checklist: 30 },
  { id: "ph-08", departmentId: "dept-credit", startedOn: "2025-02-17",
    firstTask: 4, fiveTasks: 22, firstGoal: 13, training: 21,
    checklist: 27 },
];

/* ------------------------------ one-to-ones ---------------------- */

export interface OpsRecognition { id: string; employeeId: string;
  fromId: string; on: string; text: string }

export const OPS_RECOGNITION: readonly OpsRecognition[] = [
  { id: "rec-1", employeeId: "emp-017", fromId: "emp-016",
    on: "2026-10-09", text: "Cleared the rejected-payment backlog before " +
    "the weekend." },
  { id: "rec-2", employeeId: "emp-018", fromId: "emp-016",
    on: "2026-10-21", text: "Wrote up the cut-off checklist for new " +
    "starters." },
];

/** A meeting held before today: what was left open. */
export interface OpsMeeting { id: string; managerId: string;
  employeeId: string; on: string; shared: string[];
  openQuestions: string[];
  /** The manager's own notes; never shown to the employee. */
  privateNote: string }

export const OPS_MEETINGS: readonly OpsMeeting[] = [
  { id: "mtg-1", managerId: "emp-016", employeeId: "emp-017",
    on: "2026-09-29", shared: ["Cut-off checklist", "Cover for the " +
      "archive desk"], openQuestions: ["Can the archive desk be covered " +
      "in the second week of November?"],
    privateNote: "Seems stretched; consider whether the archive desk " +
      "cover is fair before raising the grade question." },
  { id: "mtg-2", managerId: "emp-016", employeeId: "emp-018",
    on: "2026-10-06", shared: ["First goal", "Training plan"],
    openQuestions: ["Which training slot suits the October close?"],
    privateNote: "Quiet in groups. Keep praise specific." },
];

/* ------------------------------ PPE and uniform ------------------ */

export interface OpsItemType { id: string; name: string;
  kind: "ppe" | "uniform"; lifeMonths: number; sizes: string[] }

export const OPS_ITEM_TYPES: readonly OpsItemType[] = [
  { id: "ty-vest", name: "High-visibility vest", kind: "ppe",
    lifeMonths: 12, sizes: ["M", "L", "XL"] },
  { id: "ty-shoes", name: "Safety shoes", kind: "ppe", lifeMonths: 12,
    sizes: ["40", "42", "44"] },
  { id: "ty-blazer", name: "Branch blazer", kind: "uniform",
    lifeMonths: 24, sizes: ["S", "M", "L"] },
  { id: "ty-scarf", name: "Branch scarf or tie", kind: "uniform",
    lifeMonths: 12, sizes: ["One size"] },
];

export interface OpsStock { typeId: string; size: string; onHand: number;
  needed: number }

export const OPS_STOCK: readonly OpsStock[] = [
  { typeId: "ty-vest", size: "L", onHand: 6, needed: 4 },
  { typeId: "ty-shoes", size: "42", onHand: 1, needed: 3 },
  { typeId: "ty-blazer", size: "M", onHand: 3, needed: 2 },
  { typeId: "ty-scarf", size: "One size", onHand: 8, needed: 6 },
];

export interface OpsIssue { id: string; employeeId: string;
  typeId: string; size: string; issuedOn: string; expiresOn: string }

export const OPS_ISSUES: readonly OpsIssue[] = [
  { id: "iss-1", employeeId: "emp-020", typeId: "ty-vest", size: "L",
    issuedOn: "2025-12-01", expiresOn: "2026-11-20" },
  { id: "iss-2", employeeId: "emp-020", typeId: "ty-shoes", size: "42",
    issuedOn: "2025-06-10", expiresOn: "2026-06-10" },
  { id: "iss-3", employeeId: "emp-007", typeId: "ty-blazer", size: "M",
    issuedOn: "2025-10-08", expiresOn: "2027-10-08" },
  { id: "iss-4", employeeId: "emp-007", typeId: "ty-scarf",
    size: "One size", issuedOn: "2025-10-08", expiresOn: "2026-12-10" },
  { id: "iss-5", employeeId: "emp-014", typeId: "ty-blazer", size: "L",
    issuedOn: "2024-03-10", expiresOn: "2026-03-10" },
  { id: "iss-6", employeeId: "emp-009", typeId: "ty-scarf",
    size: "One size", issuedOn: "2026-10-05", expiresOn: "2027-10-05" },
];

/* ------------------------------ housing -------------------------- */

export interface OpsBed { id: string; room: string }
export interface OpsUnit { id: string; name: string; siteId: string;
  beds: OpsBed[]; leaseEndsOn: string; utilityDueOn: string;
  utilityKind: string; monthlyLease: Fils }

const beds = (unit: string, rooms: number, per: number): OpsBed[] =>
  Array.from({ length: rooms * per }, (_x, i) => ({
    id: `${unit}-b${String(i + 1)}`,
    room: `Room ${String(Math.floor(i / per) + 1)}` }));

export const OPS_UNITS: readonly OpsUnit[] = [
  { id: "un-1", siteId: "br-khalidiya",
    get name() { return `Staff flat A, ${placeArea("br-khalidiya")}`; },
    beds: beds("un-1", 2, 2), leaseEndsOn: "2027-02-14",
    utilityDueOn: "2026-11-30", utilityKind: "Water and electricity",
    monthlyLease: fils(950000n) },
  { id: "un-2", siteId: "br-al-ain",
    get name() { return `Staff flat B, ${placeArea("br-al-ain")}`; },
    beds: beds("un-2", 3, 2), leaseEndsOn: "2026-12-20",
    utilityDueOn: "2026-12-05", utilityKind: "Water and electricity",
    monthlyLease: fils(780000n) },
];

/** Who sleeps in which bed at the start. */
export const OPS_OCCUPANCY: Readonly<Record<string, string>> = {
  "un-1-b1": "emp-007", "un-1-b2": "emp-008", "un-2-b1": "emp-009",
};

/** Incoming hires who might need a bed (a person starting soon). */
export interface OpsIncoming { id: string; name: string; siteId: string;
  startsOn: string }
export const OPS_INCOMING: readonly OpsIncoming[] = [
  { id: "in-1", name: "Faisal Chaudhry", siteId: "hq-abu-dhabi",
    startsOn: "2026-11-16" },
  { id: "in-2", siteId: "br-al-ain", startsOn: "2026-12-01",
    get name() {
      return `A new ${jobLabel("teller").toLowerCase()} ` +
        `(${placeArea("br-al-ain")})`;
    } },
];

/* ------------------------------ contractors ---------------------- */

export interface OpsInvoice { month: string; amount: Fils }
export interface OpsContractor { id: string; name: string; work: string;
  startedOn: string; fixedHours: boolean; companyEmail: boolean;
  exclusivity: boolean; invoices: OpsInvoice[] }

const monthly = (from: number, n: number, amount: bigint[])
  : OpsInvoice[] => Array.from({ length: n }, (_x, i) => ({
  month: `2026-${String(from + i).padStart(2, "0")}`,
  amount: fils(amount[i % amount.length]!) }));

export const OPS_CONTRACTORS: readonly OpsContractor[] = [
  { id: "ct-1", name: "Daniel Okoye", work: "Reporting developer",
    startedOn: "2023-02-01", fixedHours: true, companyEmail: true,
    exclusivity: true, invoices: monthly(5, 6, [1800000n]) },
  { id: "ct-2", name: "Layla Haddad", work: "Brand designer",
    startedOn: "2026-06-01", fixedHours: false, companyEmail: false,
    exclusivity: false, invoices: monthly(7, 4, [420000n, 650000n,
      300000n, 510000n]) },
  { id: "ct-3", name: "Tomas Novak", work: "Branch fit-out supervisor",
    startedOn: "2024-11-01", fixedHours: true, companyEmail: false,
    exclusivity: false, invoices: monthly(5, 6, [1250000n]) },
  { id: "ct-4", name: "Mona Qasim", work: "Translator",
    startedOn: "2025-03-01", fixedHours: false, companyEmail: true,
    exclusivity: false, invoices: monthly(8, 3, [200000n, 340000n,
      180000n]) },
];

/** The demo's today for this pack (the data's own date). */
export const OPS_AS_OF = AS_OF;
