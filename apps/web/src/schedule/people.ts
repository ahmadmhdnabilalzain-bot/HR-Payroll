import type { DemoData } from "../demo/data/types";
import type { Recipient } from "./model";

/** The people a list of recipients stands for (a role is its seat's
 * person), without repeats, in the order named. */
export function idsOf(d: DemoData, rs: readonly Recipient[]): string[] {
  const p = d.people.personas();
  const byRole = { hr: p.hrId, gm: p.gmId, manager: p.managerId,
    employee: p.employeeId, it: p.itId };
  const all = rs.map((r) => r.kind === "person" ? r.id : byRole[r.role]);
  return all.filter((id, i) => all.indexOf(id) === i);
}
