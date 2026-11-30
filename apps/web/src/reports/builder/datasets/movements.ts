import type { BuilderDataset, DataRow } from "../types";
import { col, peopleOf, w } from "./util";

/** The same day one year earlier, as ISO text (no clock). */
const yearBefore = (iso: string): string =>
  `${Number(iso.slice(0, 4)) - 1}${iso.slice(4)}`;

/** Joiners (in the last year or still to join) and leavers. */
export const MOVEMENTS_DATASET: BuilderDataset = {
  id: "headcount-movements",
  label: w("Joiners and leavers", "المنضمون والمغادرون"),
  source: w("Joining and leaving dates on the staff list.",
    "تواريخ الالتحاق والمغادرة في قائمة الموظفين."),
  roles: ["hr", "gm"],
  grants: ["auditor_readonly", "chairman_readonly"],
  columns: [
    col("employee", "Employee", "الموظف", "text"),
    col("department", "Department", "القسم", "enum"),
    col("movement", "Movement", "الحركة", "enum"),
    col("date", "Date", "التاريخ", "date"),
    col("grade", "Grade", "الدرجة", "number"),
  ],
  rows: (ctx) => {
    const since = yearBefore(ctx.data.people.asOf);
    return peopleOf(ctx).flatMap((p): DataRow[] => {
      const out: DataRow[] = [];
      if (p.joinedOn >= since || p.status === "joining") {
        out.push({ employee: p.name.en, department: p.department.en,
          movement: "Joiner", date: p.joinedOn, grade: p.grade });
      }
      if (p.leftOn !== null) {
        out.push({ employee: p.name.en, department: p.department.en,
          movement: "Leaver", date: p.leftOn, grade: p.grade });
      }
      return out;
    });
  },
  explain: w(
    "A joiner joined in the year before the demo's today, or is yet to " +
    "join; a leaver has a last day. Read from the staff list.",
    "المنضم التحق خلال السنة السابقة ليوم العرض أو لم يلتحق بعد؛ " +
    "والمغادر له يوم أخير. من قائمة الموظفين."),
};
