import { loadTimeSource, peekTime } from "../../../demo/data/time-load";
import type { BuilderDataset, DataRow } from "../types";
import { col, peopleOf, w } from "./util";

/** Loads the Time data (its own chunk); call before the first run. */
export async function loadOvertimeRows(): Promise<void> {
  await loadTimeSource();
}

const hours = (minutes: number): number => Math.round(minutes / 6) / 10;

/** Overtime per person for the month, from the Time sheets. */
export const OVERTIME_DATASET: BuilderDataset = {
  id: "overtime",
  label: w("Overtime", "العمل الإضافي"),
  source: w("The month's time sheets and overtime claims.",
    "سجلات الدوام ومطالبات العمل الإضافي للشهر."),
  roles: ["hr", "gm"],
  grants: ["auditor_readonly", "chairman_readonly", "finance_officer"],
  columns: [
    col("employee", "Employee", "الموظف", "text"),
    col("department", "Department", "القسم", "enum"),
    col("workingDays", "Working days", "أيام العمل", "number"),
    col("presentDays", "Days present", "أيام الحضور", "number"),
    col("overtimeHours", "Overtime hours", "ساعات العمل الإضافي", "number"),
    col("nightHours", "Night overtime hours", "ساعات الإضافي الليلي",
      "number"),
    col("lateCount", "Late arrivals", "مرات التأخر", "number"),
    col("claimValue", "Overtime claimed", "العمل الإضافي المطالب به",
      "money", true),
  ],
  rows: (ctx) => {
    const t = peekTime();
    if (t === null) return [];
    const names = new Map(peopleOf(ctx).map((x) => [x.id, x]));
    return t.sheets.map((s): DataRow => {
      const who = names.get(s.employeeId);
      const claim = t.claims.filter((c) => c.employeeId === s.employeeId)
        .reduce<bigint>((n, c) => n + c.value, 0n);
      return { employee: who?.name.en ?? s.employeeId,
        department: who?.department.en ?? "",
        workingDays: s.workingDays, presentDays: s.presentDays,
        overtimeHours: hours(s.overtimeMinutes),
        nightHours: hours(s.nightOvertimeMinutes),
        lateCount: s.late.length, claimValue: claim };
    });
  },
  explain: w(
    "One row per person from the Time sheets, once the Time data has " +
    "loaded. Claimed overtime is one person's pay.",
    "صف لكل شخص من سجلات الدوام بعد تحميل بيانات الدوام. " +
    "العمل الإضافي المطالب به أجر شخص بعينه."),
};
