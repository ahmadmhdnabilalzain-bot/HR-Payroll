import type { GratuityAccrual } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { tenantCompany } from "../tenant/company";
import type { AccrualPosting } from "../ledger/derive";
import { RUN as CURRENT } from "../demo/run";
import { accrualOf, accrualPeople, gaPostings, liabilityOf }
  from "./model";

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

/**
 * A person's accrued gratuity on a date, by the same engine function
 * as the report (a range of one day), for the loan limit. Null when
 * nothing is accrued (under a year, not applicable, refused), with the
 * engine's outcome so the screen can say why.
 */
export function accruedOn(d: DemoData, s: DemoState, id: string,
  date: string): { accrued: bigint | null; outcome: string } {
  const people = peopleOf(d).filter((p) => p.ref === id);
  const l = liabilityOf(people, date, date, s.gratAcc.method);
  const r = l.rows[0];
  if (r === undefined) return { accrued: null, outcome: "not-started" };
  return { accrued: r.closing > 0n ? r.closing : null,
    outcome: r.outcome };
}
