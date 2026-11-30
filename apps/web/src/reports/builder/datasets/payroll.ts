import type { BuilderDataset } from "../types";
import { col, lineSum, peopleOf, slipOf, w } from "./util";

/** Payroll lines of the latest run: every amount is one person's pay. */
export const PAYROLL_DATASET: BuilderDataset = {
  id: "payroll-lines",
  label: w("Payroll lines, latest run", "بنود الرواتب، آخر دورة"),
  source: w("The payslips of the latest pay run, line by line.",
    "قسائم الرواتب لآخر دورة، بنداً بنداً."),
  roles: ["hr", "gm"],
  grants: ["finance_officer", "accountant"],
  columns: [
    col("employee", "Employee", "الموظف", "text"),
    col("department", "Department", "القسم", "enum"),
    col("month", "Pay month", "شهر الراتب", "date"),
    col("held", "Held from the file", "محجوز من الملف", "enum"),
    col("basic", "Basic salary", "الراتب الأساسي", "money", true),
    col("housing", "Housing", "السكن", "money", true),
    col("transport", "Transport", "المواصلات", "money", true),
    col("overtime", "Overtime", "العمل الإضافي", "money", true),
    col("otherEarn", "Other earnings", "إيرادات أخرى", "money", true),
    col("gross", "Gross pay", "إجمالي الراتب", "money", true),
    col("deductions", "Deductions", "الخصومات", "money", true),
    col("net", "Net pay", "صافي الراتب", "money", true),
  ],
  rows: (ctx) => peopleOf(ctx).flatMap((p) => {
    const s = slipOf(ctx, p.id);
    if (s === null) return [];
    const basic = lineSum(s, "earning", ["basic"]) ?? 0n;
    const housing = lineSum(s, "earning", ["housing"]) ?? 0n;
    const transport = lineSum(s, "earning", ["conveyance"]) ?? 0n;
    const overtime = lineSum(s, "earning", ["overtime"]) ?? 0n;
    return [{ employee: p.name.en, department: p.department.en,
      month: s.month, held: s.held === null ? "No" : "Yes",
      basic, housing, transport, overtime,
      otherEarn: s.grossFils - basic - housing - transport - overtime,
      gross: s.grossFils, deductions: s.deductionsFils,
      net: s.netFils }];
  }),
  explain: w(
    "One row per payslip of the latest run, read from the same payslips " +
    "as the run. Other earnings is gross less the four named lines.",
    "صف لكل قسيمة في آخر دورة، من القسائم نفسها. الإيرادات الأخرى هي " +
    "الإجمالي مطروحاً منه البنود الأربعة المسماة."),
};
