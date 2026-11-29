import { dateOf, displayDate } from "./display";
import { seatPeople } from "./fill-seats";
import type { DemoWarning, VisaCase } from "./papers";
import type { DemoCompany } from "./types";

/**
 * Finished papers for the lists that held one or two rows (LEDGER 24v):
 * visa and Emirates ID cases that were completed, and warnings that
 * were given and closed. Nothing is open, so the papers queues, the
 * Home counts and "Waiting on HR" do not move. Records only; no
 * deduction or penalty is worked out. Fictional.
 */

const nameOf = (c: DemoCompany, id: string): string =>
  c.employees.find((e) => e.id === id)?.fullName ?? id;
/** Only the demo company's own roster (the same ids are other people in
 * another tenant's workforce). */
const has = (c: DemoCompany, id: string): boolean =>
  seatPeople(c).length > 0 && c.employees.some((e) => e.id === id
    && e.leavingDate === null);

const FEES = "Government fees are not shown: no fee schedule is loaded.";

type Stage = [string, string];

/** [id, employee, kind, stages: [label, day]]: every stage is done. */
const VISAS: readonly [string, string, string, Stage[]][] = [
  ["vc-4", "emp-012", "Residence visa renewal", [
    ["Application submitted", "2026-08-03"],
    ["Medical fitness test", "2026-08-10"],
    ["Emirates ID biometrics", "2026-08-17"],
    ["Visa stamping", "2026-08-24"]]],
  ["vc-5", "emp-023", "Emirates ID renewal", [
    ["Renewal application", "2026-09-07"],
    ["Emirates ID biometrics", "2026-09-14"],
    ["Card collected", "2026-09-21"]]],
  ["vc-6", "emp-016", "Residence visa renewal", [
    ["Application submitted", "2026-07-06"],
    ["Medical fitness test", "2026-07-13"],
    ["Visa stamping", "2026-07-27"]]],
];

export function fillVisas(c: DemoCompany): VisaCase[] {
  return VISAS.filter(([, id]) => has(c, id)).map(([id, who, kind,
    stages]) => ({ id, employeeId: who, kind, expiresOn: null,
    status: "completed" as const, feesNote: FEES,
    stages: stages.map(([label, day]) => ({ label, date: day, done: true,
      display: `${label}: ${displayDate(day)}` })),
    display: { name: nameOf(c, who), kind, expires: "",
      status: "Completed" } }));
}

/** [id, employee, level, kind, reason, evidence days, issued by]. */
const WARNINGS: readonly [string, string, string,
  DemoWarning["reasonKind"], string, string[], string][] = [
  ["wr-3", "emp-007", "Verbal warning", "late-arrival",
    "Late on 3 days in September.", ["2026-09-08", "2026-09-15",
      "2026-09-22"], "emp-016"],
  ["wr-4", "emp-010", "Verbal warning", "conduct",
    "Cash drawer left open at the counter during a break.",
    ["2026-08-19"], "emp-003"],
  ["wr-5", "emp-018", "First written warning", "late-arrival",
    "Late on 5 days in August; a verbal warning was given in July.",
    ["2026-08-04", "2026-08-11", "2026-08-12", "2026-08-25",
      "2026-08-27"], "emp-016"],
];

export function fillWarnings(c: DemoCompany): DemoWarning[] {
  return WARNINGS.filter(([, who]) => has(c, who)).map(([id, who, level,
    reasonKind, reason, evidence, by]) => ({ id, employeeId: who, level,
    reasonKind, reason, status: "closed" as const, issuedBy: by,
    evidence: evidence.map(dateOf),
    deductionNote: "No deduction: warnings are recorded only; any " +
      "penalty is not computed.",
    display: { name: nameOf(c, who), issuedBy: nameOf(c, by),
      status: "Closed" } }));
}
