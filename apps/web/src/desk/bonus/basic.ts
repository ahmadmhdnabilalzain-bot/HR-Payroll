import { demoCompany } from "../../tenant/company";
import type { BasicOf } from "./model";

let basics: ReadonlyMap<string, bigint> | null = null;

/** Monthly basic pay by person, from the demo company's own records:
 * the same figure the pay run starts from, never changed by a draft. */
export const basicOfCompany: BasicOf = (id) => {
  basics ??= new Map(demoCompany().employees.map((e) =>
    [e.id, e.basicMonthly]));
  return basics.get(id) ?? null;
};
