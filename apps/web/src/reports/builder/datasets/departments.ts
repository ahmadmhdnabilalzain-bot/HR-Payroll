import type { BuilderDataset } from "../types";
import { col, w } from "./util";

/** Headcount and cost by department: department totals, not one
 * person's pay, so seats with totals may read them. */
export const DEPARTMENTS_DATASET: BuilderDataset = {
  id: "department-cost",
  label: w("Headcount and cost by department",
    "عدد الموظفين والتكلفة حسب القسم"),
  source: w("The pay run's department totals.",
    "إجماليات الأقسام في دورة الرواتب."),
  roles: ["hr", "gm"],
  grants: ["finance_officer", "accountant", "auditor_readonly",
    "chairman_readonly"],
  columns: [
    col("department", "Department", "القسم", "text"),
    col("headcount", "People", "عدد الموظفين", "number"),
    col("cost", "Gross cost", "التكلفة الإجمالية", "money"),
  ],
  rows: (ctx) => ctx.data.departments().map((d) => ({
    department: d.name.en, headcount: d.headcount, cost: d.costFils })),
  explain: w(
    "One row per department from the pay run: people on the run and " +
    "their gross pay added up.",
    "صف لكل قسم من دورة الرواتب: عدد الموظفين وإجمالي رواتبهم."),
};
