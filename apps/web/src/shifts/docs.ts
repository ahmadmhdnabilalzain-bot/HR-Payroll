import type { Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { PdfCell, PdfDoc } from "../pdf/types";
import type { ShiftsView } from "./model";
import { branchFigures, reportRows } from "./figures";

/**
 * The documents of Shifts as data: one builder for the PDF, the CSV
 * and the Excel file, so a file and its screen show the same figures.
 * Amounts go in as `{ fils }` cells; the PDF and data exports mask
 * them while amounts are hidden.
 */
const fils = (f: Fils): PdfCell => ({ fils: f });

export function rosterDoc(d: DemoData, v: ShiftsView, branchId: string,
  monday: string, published: boolean): PdfDoc {
  const week = d.shifts.lib.datesOf(monday, 1);
  const rows = v.rows.filter((r) => d.shifts.people.find((x) =>
    x.id === r.employeeId)!.branchId === branchId ||
    r.cells.some((c) => week.includes(c.date) && c.branchId === branchId &&
      c.kind === "shift"));
  const word = (c: ShiftsView["rows"][number]["cells"][number]): string => {
    if (c.kind !== "shift" || c.shiftId === null) {
      return c.kind === "holiday" ? c.holiday ?? "Holiday"
        : c.kind === "away" ? "Cannot work" : c.kind === "leave"
          ? "Leave" : c.kind === "rest" ? "Rest day" : "Off";
    }
    const def = d.shifts.shifts.find((x) => x.id === c.shiftId)!;
    return `${def.label} ${d.shifts.lib.hours(def, c.ramadan, c.date)}`;
  };
  return { kind: "list", landscape: true,
    title: `Roster, ${d.shifts.branch(branchId).name}`,
    subtitle: `Week of ${d.shifts.lib.dayWord(monday)}, ` +
      (published ? "published" : "draft, not yet published"),
    sections: [{ table: { columns: ["Person", ...week.map((x) =>
      d.shifts.lib.dayWord(x))], rows: rows.map((r): PdfCell[] => [
      d.shifts.people.find((x) => x.id === r.employeeId)!.name,
      ...week.map((x) => word(r.cells.find((c) => c.date === x)!))]) } }] };
}

export function payDoc(d: DemoData, v: ShiftsView, signed: Record<string,
  string>): PdfDoc {
  const f = branchFigures(d, v);
  return { kind: "report", title: "Pay run by branch",
    subtitle: "October 2026. A breakdown of the one company pay run: the " +
      "rows add up to the company figures.",
    sections: [{ heading: "Branches", table: {
      columns: ["Branch", "Cost centre", "People", "Gross", "Overtime and " +
        "premiums", "Net", "In the salary file", "Held", "Sign off"],
      rows: f.rows.map((r): PdfCell[] => [r.name, r.costCentre,
        r.pay.headcount, fils(r.pay.gross), fils(r.pay.extra),
        fils(r.pay.net), fils(r.pay.file), fils(r.pay.held),
        signed[r.id] ?? "Waiting"]),
      total: ["Company", "", f.rows.reduce((n, r) => n + r.pay.headcount, 0),
        fils(f.totals.gross), fils(f.totals.extra), fils(f.totals.net),
        fils(f.totals.file), fils(f.totals.held), ""] } },
    { heading: "Adds up to the company figures", table: {
      columns: ["Figure", "Branches", "Company", "Result"],
      rows: f.tie.map((t): PdfCell[] => [t.label, t.id === "people"
        ? Number(t.branches) : fils(t.branches), t.id === "people"
        ? Number(t.company) : fils(t.company),
      t.ok ? "Adds up" : "Does not add up"]) } }] };
}

export function reportDoc(d: DemoData, v: ShiftsView, which: "budget" |
  "overtime" | "coverage"): PdfDoc {
  const r = reportRows(d, v);
  if (which === "budget") {
    return { kind: "report", title: "Labour cost against budget",
      subtitle: "October 2026, loans of staff split by days. Budgets are " +
        "samples.", sections: [{ table: {
        columns: ["Branch", "Budget", "Labour cost", "Difference",
          "Used"], rows: r.budget.map((x): PdfCell[] => [x.name,
          fils(x.budget), fils(x.cost), fils(x.diff), `${x.used}%`]) } }] };
  }
  if (which === "overtime") {
    return { kind: "report", title: "Overtime and premiums by branch",
      subtitle: "Paid in October, and planned in the 8-week roster.",
      sections: [{ table: { columns: ["Branch", "Paid in October",
        "Planned in the roster", "Planned overtime", "Rest-day or " +
        "holiday days"], rows: r.overtime.map((x): PdfCell[] => [x.name,
        fils(x.paid), fils(x.planned), x.minutes, x.restDays]) } }] };
  }
  return { kind: "report", title: "Coverage against cost",
    subtitle: "The 8-week roster. Hours are rule hours: each hour a " +
      "coverage rule applies to.", sections: [{ table: { columns: ["Branch",
      "Rule hours", "Short hours", "Over-cover hours", "Covered",
      "Planned extra pay"], rows: r.coverage.map((x): PdfCell[] => [x.name,
      x.hours, x.gap, x.over, `${x.pct}%`, fils(x.extra)]) } }] };
}
