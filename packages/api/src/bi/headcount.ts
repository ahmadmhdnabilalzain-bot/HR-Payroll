import type { DatasetProvider } from "./port";
import type { BiCell, BiDataset } from "./types";

const w = (en: string, ar: string) => ({ en, ar });
const col = (id: string, en: string, ar: string,
  kind: "text" | "date") => ({ id, label: w(en, ar), kind, pay: false });

const HEADCOUNT: BiDataset = { id: "headcount",
  label: w("Headcount", "عدد الموظفين"), columns: [
    col("number", "Number", "الرقم", "text"),
    col("fullName", "Name", "الاسم", "text"),
    col("jobTitle", "Job title", "المسمى الوظيفي", "text"),
    col("department", "Department", "القسم", "text"),
    col("joiningDate", "Joining date", "تاريخ الالتحاق", "date")] };

interface Row { number: string; full_name: string; job_title: string;
  department: string | null; joining_date: string }

/** Headcount over the people tables: no pay column at all. */
export const headcountProvider: DatasetProvider = {
  datasets: () => [HEADCOUNT],
  async rows(id, ctx) {
    if (id !== "headcount" || ctx.tx === undefined) return [];
    const rs = await ctx.tx.query<Row>(
      `SELECT e.number, e.full_name, e.job_title, d.name AS department,
         e.joining_date FROM employees e LEFT JOIN departments d
         ON d.company_id = e.company_id AND d.id = e.department_id
       WHERE e.company_id = $1 AND e.last_working_date IS NULL
       ORDER BY e.number`, [ctx.companyId]);
    return rs.map((r): BiCell[] => [r.number, r.full_name, r.job_title,
      r.department, r.joining_date]);
  },
};
