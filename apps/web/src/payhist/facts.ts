import type { tenantCompany } from "../tenant/company";
import type { RevisionFacts } from "@payroll/engine";
import { historyOf, type PayHistSlice } from "./model";

type DemoCompany = ReturnType<typeof tenantCompany>;

/** The employee record as the revision import reads it. */
export function revisionFacts(c: DemoCompany, h: PayHistSlice["payHist"])
  : (id: string) => RevisionFacts | null {
  const byId = new Map(c.employees.map((e) => [e.id, e]));
  return (id) => {
    const e = byId.get(id);
    return e === undefined ? null : { joiningDate: e.joiningDate,
      currentBasic: Number(e.basicMonthly),
      stored: historyOf(h, id).map((r) => r.effective) };
  };
}

/**
 * A sample history for the presenter: three people with no history
 * yet, each from their joining date, a mid-way rise, and today's basic
 * as the last row. Fictional figures, derived from the record.
 */
export function sampleHistory(c: DemoCompany, h: PayHistSlice["payHist"],
  asOf: string): string {
  const rows = ["employee_id,effective_date,basic_monthly,reason"];
  const dirhams = (f: number): string => (f / 100).toFixed(2);
  const pick = c.employees.filter((e) => e.joiningDate < "2024-01-01" &&
    e.joiningDate < asOf && historyOf(h, e.id).length === 0).slice(0, 3);
  for (const e of pick) {
    const now = Number(e.basicMonthly);
    const start = Math.round(now * 0.85 / 100) * 100;
    const mid = Math.round(now * 0.93 / 100) * 100;
    rows.push(`${e.id},${e.joiningDate},${dirhams(start)},On joining`,
      `${e.id},2024-01-01,${dirhams(mid)},Annual review`,
      `${e.id},2025-01-01,${dirhams(now)},Annual review`);
  }
  return rows.join("\n");
}

interface Dated { employeeId: string; effective: string; basic: number }

/**
 * The basic before each row, from the person's whole history: what is
 * stored already and the rows given, by date. Null for the first.
 */
export function beforeOf(h: PayHistSlice["payHist"], rows: readonly Dated[])
  : (number | null)[] {
  return rows.map((r) => {
    const all: Dated[] = [...historyOf(h, r.employeeId),
      ...rows.filter((x) => x.employeeId === r.employeeId)];
    const earlier = all.filter((x) => x.effective < r.effective)
      .sort((a, b) => a.effective.localeCompare(b.effective));
    return earlier.at(-1)?.basic ?? null;
  });
}
