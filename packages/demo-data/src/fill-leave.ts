import { addDays } from "@payroll/engine";
import { workingDaysBetween } from "./calendar";
import { seatPeople } from "./fill-seats";
import { holidays } from "./wpd-templates";
import type { DemoCompany, DemoLeaveRequest, LeaveStatus } from "./types";

/**
 * Decided leave for the seats' own pages and the leave lists (LEDGER
 * 24v): days already taken, and one request turned down. All are in the
 * past, none is pending, so the approvals queues, the cover desk and the
 * "Waiting for a decision" count do not move, and "who is off" and the
 * attendance feed stay as they were. Annual leave only, paid, on
 * ordinary working weeks (no public holiday inside), so no pay input
 * changes. Fictional.
 */

/** [employee, from, to, status, reason]. */
const PLAN: readonly [string, string, string, LeaveStatus, string][] = [
  ["emp-028", "2026-08-10", "2026-08-14", "approved", "reason.travel"],
  ["emp-028", "2026-10-05", "2026-10-06", "approved", "reason.family"],
  ["emp-001", "2026-08-17", "2026-08-21", "approved", "reason.rest"],
  ["emp-001", "2026-10-12", "2026-10-13", "approved", "reason.personal"],
  ["emp-016", "2026-09-07", "2026-09-11", "approved", "reason.family"],
  ["emp-016", "2026-10-14", "2026-10-15", "approved", "reason.rest"],
  ["emp-017", "2026-09-28", "2026-09-28", "rejected", "reason.rest"],
  ["emp-030", "2026-08-24", "2026-08-28", "approved", "reason.travel"],
  ["emp-030", "2026-10-19", "2026-10-20", "approved", "reason.family"],
  ["emp-026", "2026-09-21", "2026-09-25", "approved", "reason.family"],
  ["emp-026", "2026-10-13", "2026-10-14", "approved", "reason.travel"],
  ["emp-027", "2026-08-31", "2026-09-04", "approved", "reason.rest"],
  ["emp-027", "2026-10-15", "2026-10-16", "approved", "reason.personal"],
  ["emp-020", "2026-09-01", "2026-09-04", "approved", "reason.travel"],
  ["emp-020", "2026-10-08", "2026-10-09", "approved", "reason.family"],
  ["emp-002", "2026-09-08", "2026-09-10", "approved", "reason.rest"],
  ["emp-002", "2026-10-12", "2026-10-13", "approved", "reason.travel"],
  ["emp-024", "2026-08-03", "2026-08-07", "approved", "reason.travel"],
  ["emp-024", "2026-10-19", "2026-10-20", "approved", "reason.personal"],
  ["emp-031", "2026-09-14", "2026-09-17", "approved", "reason.travel"],
  ["emp-031", "2026-10-06", "2026-10-07", "approved", "reason.family"],
  ["emp-029", "2026-08-17", "2026-08-20", "approved", "reason.rest"],
  ["emp-029", "2026-10-14", "2026-10-15", "approved", "reason.family"],
  ["emp-003", "2026-09-28", "2026-10-01", "approved", "reason.family"],
  ["emp-003", "2026-10-05", "2026-10-06", "approved", "reason.travel"],
  ["emp-004", "2026-08-24", "2026-08-27", "approved", "reason.travel"],
  ["emp-004", "2026-10-12", "2026-10-13", "approved", "reason.rest"],
  ["emp-025", "2026-09-21", "2026-09-24", "approved", "reason.rest"],
  ["emp-025", "2026-10-15", "2026-10-16", "approved", "reason.personal"],
];

/** Working days of a span, the public holidays left out (as the leave
 * screens count them), in halves. */
const halves = (from: string, to: string): number =>
  workingDaysBetween(from, to).filter((d) => !holidays().some((h) =>
    d >= h.from && d <= h.to)).length * 2;

export function fillLeave(c: DemoCompany): DemoLeaveRequest[] {
  const seats = new Set(seatPeople(c));
  const planned = PLAN.filter(([id]) => seats.has(id)).map(([id, from, to,
    status, reasonKey]) => ({ id, from, to, status, reasonKey }));
  // Everyone else on the roster has a short break already taken, so a
  // person's Leave requests tab is never empty (joined before it).
  const others = c.employees.filter((e) => e.leavingDate === null
    && !seats.has(e.id) && !c.leaveRequests.some((r) =>
      r.employeeId === e.id));
  const taken = others.flatMap((e, i) => {
    const from = addDays("2026-08-03", (i % 8) * 7 + (i % 3));
    return e.joiningDate >= from ? [] : [{ id: e.id, from,
      to: addDays(from, 2), status: "approved" as LeaveStatus,
      reasonKey: ["reason.travel", "reason.family", "reason.rest"][i % 3]!
    }];
  });
  return [...planned, ...taken].map((p, i) => ({
    id: `lr-${String(101 + i)}`, employeeId: p.id,
    leaveTypeId: "lt-annual", startDate: p.from, endDate: p.to,
    halves: halves(p.from, p.to), status: p.status,
    reasonKey: p.reasonKey }));
}
