import type { tenantCompany } from "../tenant/company";
import { SETTLE_COLUMNS, type LeaverFacts } from "@payroll/engine";

type DemoCompany = ReturnType<typeof tenantCompany>;

/**
 * A sample file for the presenter, from the demo company's own staff:
 * the person on unpaid leave (so the unpaid days visibly shorten the
 * service) and two others with no special case. Fictional people,
 * fictional dates; nothing is booked until HR books it.
 */
export function sampleFile(c: DemoCompany,
  facts: (id: string) => LeaverFacts | null, lastDay: string): string {
  const free = (id: string): boolean => facts(id)?.settled === false;
  const unpaid = c.employees.find((e) => e.cases.includes("unpaid-leave") &&
    free(e.id));
  const plain = c.employees.filter((e) => e.cases.length === 0 &&
    e.workerClass === "expat-full-time" && free(e.id) &&
    e.joiningDate < lastDay).slice(0, 2);
  const rows: string[] = [];
  if (unpaid !== undefined) {
    rows.push(`${unpaid.id},${lastDay},resignation,12,6.5`);
  }
  const [a, b] = plain;
  if (a !== undefined) rows.push(`${a.id},${lastDay},notice,0,12.5`);
  if (b !== undefined) rows.push(`${b.id},${lastDay},duty-breach,0,3`);
  return [SETTLE_COLUMNS.join(","), ...rows].join("\n");
}
