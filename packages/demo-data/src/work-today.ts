/**
 * Staff schedules and the day's work (bb4): six planned weeks from the
 * demo's own week, the swap and cover requests on them, and 3 to 5
 * work tasks for each person on the payroll, tied to their job and
 * their department's goals. All FICTIONAL and fixed: no clock, no
 * randomness. The schedule shares its shifts with the roster plan
 * (time.ts `shiftOn`), so the two cannot differ.
 */
import { addDays, daysBetween } from "@payroll/engine";
import { AS_OF, isWorkingDay } from "./calendar";
import { displayDate } from "./display";
import { SCHEDULE_FROM, shiftOn, shifts } from "./time";
import type { DemoCompany, DemoEmployee } from "./types";
import { goalViews } from "./wp2";
import { managerIdFor } from "./wp3";
import { holidays } from "./wpd-templates";
import { placeShort, salaryFile, term } from "./workforce";

export const SCHEDULE_WEEKS = 6;
/** Weeks from this Monday are drafts (as the roster plan has them). */
export const DRAFT_FROM = "2026-11-16";

export type ScheduleKind = "day" | "late" | "night" | "off" | "leave" |
  "holiday";

export interface ScheduleCell {
  date: string;
  kind: ScheduleKind;
  shiftId: string | null;
  /** "08:00 to 17:00", or null when not working. */
  hours: string | null;
  /** Leave that is still waiting for a decision. */
  pending: boolean;
  /** The holiday's name, or null. */
  holiday: string | null;
}

export interface ScheduleWeek {
  /** The roster plan's id: `roster-<Monday>` (Planning publishes it). */
  id: string;
  from: string;
  to: string;
  status: "published" | "draft";
}

export interface ScheduleRow {
  employeeId: string;
  departmentId: string;
  cells: ScheduleCell[];
}

export interface SwapRequest {
  id: string;
  /** "swap": two people trade a day; "cover": one takes the other's. */
  kind: "swap" | "cover";
  fromId: string;
  toId: string;
  date: string;
  /** The manager who decides. */
  deciderId: string;
  status: "waiting" | "accepted";
  reason: string;
  display: { date: string };
}

export interface StaffSchedule {
  weeks: ScheduleWeek[];
  rows: ScheduleRow[];
  swaps: SwapRequest[];
}

const KIND: Record<string, ScheduleKind> = { "sh-hq": "day",
  "sh-branch": "day", "sh-late": "late", "sh-night": "night",
  "sh-it-night": "night" };

function holidayOn(date: string): string | null {
  return holidays().find((h) => h.from <= date && date <= h.to)?.name
    ?? null;
}

function cellOf(c: DemoCompany, e: DemoEmployee, date: string)
  : ScheduleCell {
  const none = { shiftId: null, hours: null, pending: false,
    holiday: null };
  if (!isWorkingDay(date)) return { date, kind: "off", ...none };
  const h = holidayOn(date);
  if (h !== null) return { date, kind: "holiday", ...none, holiday: h };
  const leave = c.leaveRequests.find((r) => r.employeeId === e.id &&
    r.status !== "rejected" && r.startDate <= date && date <= r.endDate);
  if (leave !== undefined) {
    return { date, kind: "leave", ...none,
      pending: leave.status === "pending" };
  }
  const s = shiftOn(e, date);
  return { date, kind: KIND[s.id] ?? "day", shiftId: s.id,
    hours: s.display.hours, pending: false, holiday: null };
}

/** The seeded requests: one waiting for a manager, one cover agreed. */
const SWAPS: Omit<SwapRequest, "display">[] = [
  { id: "sw-1", kind: "swap", fromId: "emp-018", toId: "emp-017",
    date: "2026-10-29", deciderId: "emp-016", status: "waiting",
    reason: "A family appointment on Thursday evening." },
  { id: "sw-2", kind: "cover", fromId: "emp-030", toId: "emp-031",
    date: "2026-10-30", deciderId: "emp-001", status: "accepted",
    reason: "Cover for the Friday night window after the rehearsal." },
];

/** Two people trade their planned days on one date. */
export function swapCells(rows: ScheduleRow[], s: { fromId: string;
  toId: string; date: string }): ScheduleRow[] {
  const cellFor = (id: string) => rows.find((r) => r.employeeId === id)
    ?.cells.find((x) => x.date === s.date);
  const a = cellFor(s.fromId);
  const b = cellFor(s.toId);
  if (a === undefined || b === undefined) return rows;
  return rows.map((r) => r.employeeId !== s.fromId &&
    r.employeeId !== s.toId ? r : { ...r, cells: r.cells.map((x) =>
    x.date !== s.date ? x : r.employeeId === s.fromId ? b : a) });
}

/** Six weeks of everyone's shifts, with the swaps on them. */
export function staffSchedule(c: DemoCompany): StaffSchedule {
  const dates = Array.from({ length: SCHEDULE_WEEKS * 7 }, (_, i) =>
    addDays(SCHEDULE_FROM, i));
  const weeks = Array.from({ length: SCHEDULE_WEEKS }, (_, w) => {
    const from = dates[w * 7]!;
    return { id: `roster-${from}`, from, to: dates[w * 7 + 6]!,
      status: from >= DRAFT_FROM ? "draft" as const
        : "published" as const };
  });
  const staff = c.employees.filter((e) => e.joiningDate <= AS_OF &&
    e.leavingDate === null);
  const base = staff.map((e) => ({ employeeId: e.id,
    departmentId: e.departmentId, cells: dates.map((d) =>
      cellOf(c, e, d)) }));
  const rows = SWAPS.filter((s) => s.status === "accepted")
    .reduce(swapCells, base);
  return { weeks, rows, swaps: SWAPS.map((s) => ({ ...s,
    display: { date: displayDate(s.date) } })) };
}

/** The shift words for the key: Day, Late, Night (from the templates). */
export function shiftKey(): { kind: ScheduleKind; label: string;
  hours: string }[] {
  const t = shifts();
  const of = (id: string) => t.find((x) => x.id === id)!.display.hours;
  return [{ kind: "day", label: "Day", hours: of("sh-hq") },
    { kind: "late", label: "Late", hours: of("sh-late") },
    { kind: "night", label: "Night", hours: of("sh-night") }];
}

/* ---------------------------------------------------------------- *
 * Work tasks: what each person is doing, and by when
 * ---------------------------------------------------------------- */

export type WorkLinkType = "goal" | "project";

export interface WorkTask {
  id: string;
  title: string;
  assigneeId: string;
  assignerId: string;
  dueDate: string;
  status: "open" | "done";
  /** A department goal (`goal-<dept>-<n>`) or a project, or null. */
  linkedTo: { type: WorkLinkType; id: string; label: string } | null;
  createdBy: string;
  createdOn: string;
  note: string;
}

/** Projects the tasks belong to (FICTIONAL). */
export const PROJECTS: Record<string, string> = {
  "prj-month-end": "October month-end close",
  get "prj-core-upgrade"() { return term("coreUpgrade"); },
  get "prj-branch-refit"() { return `${placeShort("br-al-ain")} refit`; },
  "prj-onboarding": "Corporate onboarding review",
};

/** [title, link]: link is a goal number (1 to 3) or a project id. */
type T = [string, number | string | null];

/** Five tasks for each job; a person gets the first 3, 4 or 5. */
const BY_JOB: Record<string, T[]> = {
  "general-manager": [["Sign off the October pay run", 1],
    ["Review the branch performance pack", 1],
    ["Sign off the core upgrade go-live plan", "prj-core-upgrade"],
    ["Answer the regulator's quarterly query", 2],
    ["Chair the staff engagement review", 3]],
  "executive-assistant": [["Prepare the board pack", 1],
    ["Book the regulator meeting room", 2],
    ["Send the management meeting minutes", 1],
    ["Update the GM's travel plan", null],
    ["Collect the engagement survey slides", 3]],
  "branch-manager": [["Check the cash count report", 3],
    ["Review counter error log", 3],
    ["Hold the morning team huddle", 1],
    ["Sign off the weekly roster", null],
    ["Follow up open customer complaints", 1]],
  "customer-service-officer": [["Call back customers from yesterday", 1],
    ["Close open account queries", 1],
    ["Open new savings accounts on the list", 2],
    ["Update the queue screen notices", null],
    ["File the signed account forms", 3]],
  teller: [["Balance the till at close", 3],
    ["Log the cash deposits over the counter", 3],
    ["Order coins for the weekend", null],
    ["Clear the cheque deposit tray", 1],
    ["Finish the counter fraud refresher", null]],
  "head-of-corporate": [["Review the new client pipeline", 1],
    ["Sign off the onboarding review", "prj-onboarding"],
    ["Meet the two largest clients", 2],
    ["Check credit applications sent", 3],
    ["Set next quarter's targets", 1]],
  "relationship-manager": [["Visit a client for the annual review", 2],
    ["Send the credit application pack", 3],
    ["Update client contact records", "prj-onboarding"],
    ["Prepare the pipeline call notes", 1],
    ["Chase missing trade licence copies", "prj-onboarding"]],
  "relationship-officer": [["Collect client KYC documents", "prj-onboarding"],
    ["Book client review meetings", 2],
    ["Update the onboarding tracker", 1],
    ["Draft the client welcome letters", 1],
    ["Check signed mandates", 3]],
  get "operations-manager"(): T[] {
    return [[`Sign off the ${salaryFile()} release`, "prj-month-end"],
      ["Review reconciliation breaks", 2],
      ["Sign off payment exceptions", 1],
      ["Plan the month-end late shift", "prj-month-end"],
      ["Check the archive request backlog", 3]];
  },
  get "payments-officer"(): T[] {
    return [["Reconcile yesterday's settlements", 2],
      ["Release outgoing payments before cut-off", 1],
      ["Clear the payment exception queue", 1],
      ["Match returned transfers", 2],
      [`Prepare the ${salaryFile()} checks`, "prj-month-end"]];
  },
  "operations-officer": [["Process standing order changes", 1],
    ["Check the nostro statement", 2],
    ["Update the operations checklist", null],
    ["Scan the signed payment instructions", 3],
    ["Close the old suspense items", 2]],
  "archive-clerk": [["Answer the archive file requests", 3],
    ["Box the September records", 3],
    ["Log new files to the register", 3],
    ["Return files to the vault", null],
    ["Check the retention list", null]],
  "credit-risk-manager": [["Sign off the watch-list review", 2],
    ["Review two credit files", 1],
    ["Sign off the model data check", 3],
    ["Brief the GM on risk limits", null],
    ["Update the risk appetite note", null]],
  "credit-analyst": [["Analyse the new credit file", 1],
    ["Review the watch-list accounts", 2],
    ["Run the model data check", 3],
    ["Update the collateral values", 1],
    ["Write the credit memo", 1]],
  "compliance-officer": [["Review the AML alert queue", 1],
    ["File the regulatory return", 3],
    ["Check staff AML training records", 2],
    ["Update the sanctions screening rules", null],
    ["Answer the audit follow-ups", 3]],
  "aml-analyst": [["AML review of flagged accounts", 1],
    ["Close the AML alerts from Monday", 1],
    ["Screen new corporate clients", "prj-onboarding"],
    ["Write the case notes for escalation", 1],
    ["Prepare the AML training quiz", 2]],
  "finance-manager": [["Sign off the month-end journals", 1],
    ["Explain the budget variances", 3],
    ["Sign off supplier payments", 2],
    ["Review the accruals list", "prj-month-end"],
    ["Brief the GM on the forecast", 3]],
  accountant: [["Post the month-end accruals", "prj-month-end"],
    ["Reconcile the supplier ledger", 2],
    ["Pay the supplier invoices due", 2],
    ["Prepare the variance schedule", 3],
    ["File the VAT working papers", 1]],
  "hr-manager": [["Prepare the October pay run", 1],
    ["Review joiner checklists", 2],
    ["Plan the appraisal timeline", 3],
    ["Renew the expiring visas", 2],
    ["Answer the probation reviews", 2]],
  "hr-officer": [["Finish the joiner checklist", 2],
    ["Update leave balances", null],
    ["Send the visa renewal reminders", 2],
    ["File the signed contracts", null],
    ["Book the fire safety briefing", null]],
  "it-manager": [["Sign off the core upgrade cut-over", "prj-core-upgrade"],
    ["Review open access requests", 2],
    ["Sign off the security patch plan", 3],
    ["Check the backup report", 1],
    ["Plan the Friday night window", "prj-core-upgrade"]],
  "systems-engineer": [["Apply the security patches", 3],
    ["Close the access requests", 2],
    ["Test the core upgrade rehearsal", "prj-core-upgrade"],
    ["Check the server alerts", 1],
    ["Update the network diagram", null]],
};

/** Days from today for each task: overdue, today, soon, later. */
const DUE: number[][] = [[-1, 0, 2, 6, 9], [0, 0, 3, 8, 13],
  [-3, 0, 1, 4, 10], [0, 1, 5, 7, 15]];

function linkOf(goals: Map<string, string>, dept: string,
  l: number | string | null): WorkTask["linkedTo"] {
  if (l === null) return null;
  if (typeof l === "string") {
    return { type: "project", id: l, label: PROJECTS[l] ?? l };
  }
  const id = `goal-${dept.slice(5)}-${l}`;
  return { type: "goal", id, label: goals.get(id) ?? "" };
}

/**
 * Each person's work, 3 to 5 tasks, given by their manager (the GM's
 * are their own). Some that fell due before today are done, some not.
 */
export function workTasks(c: DemoCompany): WorkTask[] {
  const staff = c.employees.filter((e) => e.joiningDate <= AS_OF &&
    e.leavingDate === null);
  const goals = new Map(goalViews(c, { kind: "department" })
    .map((g) => [g.id, g.title]));
  return staff.flatMap((e, i) => {
    const list = BY_JOB[e.jobKey] ?? [];
    const n = 3 + (i % 3);
    const boss = managerIdFor(c.employees, e) ?? e.id;
    return list.slice(0, n).map(([title, l], k): WorkTask => {
      const off = DUE[i % DUE.length]![k]!;
      const due = addDays(AS_OF, off);
      const done = off < 0 && i % 4 === 2;
      return { id: `wt-${e.id}-${k + 1}`, title, assigneeId: e.id,
        assignerId: boss, dueDate: due, status: done ? "done" : "open",
        linkedTo: linkOf(goals, e.departmentId, l), createdBy: boss,
        createdOn: addDays(AS_OF, Math.min(off, 0) - 5 - k), note: "" };
    });
  });
}

/** Whole days from the demo's today to a date. */
export const daysFromToday = (iso: string): number =>
  daysBetween(AS_OF, iso);
