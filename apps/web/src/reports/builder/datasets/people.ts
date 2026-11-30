import type { BuilderDataset } from "../types";
import { col, lineSum, peopleOf, slipOf, w } from "./util";

/** People: the roster, with each person's basic and gross (pay). */
export const PEOPLE_DATASET: BuilderDataset = {
  id: "people",
  label: w("People", "الموظفون"),
  source: w("The staff list and the latest payslip of each person.",
    "قائمة الموظفين وآخر قسيمة راتب لكل شخص."),
  roles: ["hr", "gm"],
  grants: ["auditor_readonly", "chairman_readonly"],
  columns: [
    col("number", "Staff number", "رقم الموظف", "text"),
    col("name", "Name", "الاسم", "text"),
    col("department", "Department", "القسم", "enum"),
    col("grade", "Grade", "الدرجة", "number"),
    col("nationality", "Nationality", "الجنسية", "enum"),
    col("joined", "Joined on", "تاريخ الالتحاق", "date"),
    col("status", "Status", "الحالة", "enum"),
    col("basic", "Basic salary", "الراتب الأساسي", "money", true),
    col("gross", "Gross pay", "إجمالي الراتب", "money", true),
  ],
  rows: (ctx) => peopleOf(ctx).map((p) => {
    const s = slipOf(ctx, p.id);
    return { number: p.number, name: p.name.en,
      department: p.department.en, grade: p.grade,
      nationality: p.nationality, joined: p.joinedOn, status: p.status,
      basic: lineSum(s, "earning", ["basic"]),
      gross: s === null ? null : s.grossFils };
  }),
  explain: w(
    "One row per person on the staff list. Basic and gross come from the " +
    "latest payslip; they are one person's pay, so only HR and the " +
    "General manager read them.",
    "صف لكل شخص في قائمة الموظفين. الأساسي والإجمالي من آخر قسيمة راتب؛ " +
    "وهما أجر شخص بعينه، لذا لا يقرؤهما إلا الموارد البشرية والمدير العام."),
};
