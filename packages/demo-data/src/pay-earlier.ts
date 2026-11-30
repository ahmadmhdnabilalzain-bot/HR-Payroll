/**
 * Pay corrections already decided (paid in an earlier run, or declined),
 * for information. Its own file: a data file is imported by its own path
 * (`@payroll/demo-data/pay-earlier`), never added to the barrel. Each
 * amount is the engine's difference for the month worked out again, and
 * none of it is read by a payslip, a past run or any run total.
 */
import {
  addDays,
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  daysInMonth,
  fils,
  formatAed,
  formatIsoDate,
} from "@payroll/engine";
import { displayDate } from "./display";
import { pastRuns, type PayCorrection } from "./pay";
import { payslipWithoutPension } from "./pension";
import type { DemoCompany } from "./types";

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const monthEnd = (m: number) => formatIsoDate({ y: 2026, m,
  d: daysInMonth(2026, m) });

/** A correction already decided: paid in an earlier run, or declined. */
export interface EarlierCorrection extends Omit<PayCorrection,
  "status" | "payIn" | "display"> {
  status: "paid" | "declined"; payIn: string | null; decidedOn: string;
  decision: string; display: { name: string; month: string; amount: string;
    decided: string } }

const earlier = (c: DemoCompany, id: string, employeeId: string,
  month: number, date: string, minutes: number, reason: string,
  status: "paid" | "declined", decided: string, decision: string)
  : EarlierCorrection => {
  const e = c.employees.find((y) => y.id === employeeId)!;
  const paid = pastRuns(c).find((r) => r.month === month)!.payslips
    .find((s) => s.employeeId === employeeId)!;
  const input = { ...paid.input, overtime: [...paid.input.overtime,
    { date, minutes, nightMinutes: 0 }] };
  const right = e.workerClass === "uae-national"
    ? payslipWithoutPension(input)
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS);
  const amount = fils(right.value.net - paid.payslip.net);
  return { id, employeeId, month, reason, paidNet: paid.payslip.net,
    correctNet: right.value.net, amount, status,
    payIn: status === "paid" ? MONTHS[Number(decided.slice(5, 7)) - 1]! :
      null, decidedOn: decided, decision, display: { name: e.fullName,
      month: `${MONTHS[month - 1]} 2026`, amount: formatAed(amount),
      decided: displayDate(decided) } };
};

/**
 * Corrections decided before the demo day (27 October): three paid in an
 * earlier run, two declined. For information: no payslip, past run or
 * run total carries them; the pending ones are payCorrections.
 */
export function earlierCorrections(c: DemoCompany): EarlierCorrection[] {
  const paid = (m: number) => addDays(monthEnd(m), -1);
  return [
    earlier(c, "cor-003", "emp-019", 6, "2026-06-11", 120, "Two hours " +
      "of overtime on 11 June were agreed but not paid.", "paid", paid(7),
    "Paid in the July run."),
    earlier(c, "cor-004", "emp-025", 7, "2026-07-14", 180, "Three hours " +
      "of overtime on 14 July were agreed but not paid.", "paid", paid(8),
    "Paid in the August run."),
    earlier(c, "cor-005", "emp-005", 8, "2026-08-12", 90, "An hour and a " +
      "half of overtime on 12 August was agreed but not paid.", "paid",
    paid(9), "Paid in the September run."),
    earlier(c, "cor-006", "emp-027", 9, "2026-09-23", 240, "Four hours " +
      "of overtime on 23 September were asked for after the month closed.",
    "declined", "2026-10-06", "Declined: the hours were not agreed by the " +
      "manager on the day."),
    earlier(c, "cor-007", "emp-029", 7, "2026-07-22", 120, "Two hours " +
      "of overtime on 22 July were asked for with no record of them.",
    "declined", "2026-08-14", "Declined: no overtime record for that day."),
  ];
}
