import type { GratuityAccrual } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { tenantCompany } from "../tenant/company";
import type { AccrualPosting } from "../ledger/derive";
import { CURRENT } from "../recon/model";
import { accrualOf, accrualPeople, gaPostings } from "./model";

/**
 * The bridge from the demo to the engine and the ledger. The people are
 * the demo company's, the department is its English name (the ledger's
 * department key, as the pay run's journal uses), and the run is the
 * demo's one month. Read by the ledger and by the report page, so the
 * two always show the same accrual.
 */
export function peopleOf(d: DemoData) {
  const names = new Map(d.departments().map((x) => [x.id, x.name.en]));
  return accrualPeople(tenantCompany(), (id) => names.get(id) ?? id);
}

export function runAccrual(d: DemoData, s: DemoState, signed: boolean)
  : GratuityAccrual | null {
  return accrualOf(peopleOf(d), CURRENT, s.gratAcc.method, signed);
}

/** `{}` while posting is off (the ledger's sources do not change). */
export function gratuityPostingsOf(d: DemoData, s: DemoState,
  signed: boolean): { gratuity?: AccrualPosting[] } {
  if (!s.gratAcc.posting) return {};
  return { gratuity: gaPostings(runAccrual(d, s, signed), true,
    d.payCalendar().asOf, personFor(d, "gm")) };
}
