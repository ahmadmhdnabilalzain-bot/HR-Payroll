import {
  balanceDue,
  fils,
  type BalanceDue,
  type LeaverFacts,
  type TraceLine,
} from "@payroll/engine";
import type { tenantCompany } from "../tenant/company";
import { settlementTotal } from "../demo/figures";
import type { DemoState } from "../demo/state";
import {
  liveRows,
  paymentsOf,
  runOf,
  runState,
  type BulkExitSlice,
} from "./model";

type DemoCompany = ReturnType<typeof tenantCompany>;

/**
 * What the screens read from the employee record and from the state,
 * worked out the same way everywhere. Pure: the company and the state
 * come in, nothing is cached here.
 */
type S = BulkExitSlice & Pick<DemoState, "otherDues">;

/** Ids of people whose settlement is worked out on its own page. */
export const seededIds = (c: DemoCompany): string[] =>
  c.payRun.settlements.map((x) => x.employeeId);

/** The employee record as the bulk import reads it. */
export function factsFor(c: DemoCompany, s: S)
  : (id: string) => LeaverFacts | null {
  const booked = new Set([...seededIds(c),
    ...liveRows(s.bulkExit).map((r) => r.employeeId)]);
  const byId = new Map(c.employees.map((e) => [e.id, e]));
  return (id) => {
    const e = byId.get(id);
    return e === undefined ? null : { joiningDate: e.joiningDate,
      lastBasicMonthly: e.basicMonthly, workerClass: e.workerClass,
      settled: booked.has(id) };
  };
}

/** A leaver whose settlement is on record, and where it came from. */
export interface Leaver {
  employeeId: string;
  lastDay: string;
  /** The settlement worked out, in fils. */
  due: number;
  /** "settlement": the person's own page; else the batch id. */
  from: string;
}

export function leaversOf(c: DemoCompany, s: S): Leaver[] {
  const seeded = c.payRun.settlements.map((x): Leaver => {
    const e = c.employees.find((y) => y.id === x.employeeId);
    return { employeeId: x.employeeId, lastDay: e?.leavingDate ?? "",
      due: Number(settlementTotal(x.result.total, s, x.employeeId)),
      from: "settlement" };
  });
  const booked = liveRows(s.bulkExit).map((r): Leaver => ({
    employeeId: r.employeeId, lastDay: r.lastDay, due: r.total,
    from: r.batch }));
  return [...seeded, ...booked];
}

/** The amounts that count as paid: payments at exit, then the paid
 * resettlement run's line. */
export function paidOf(s: S, id: string): number[] {
  const run = runOf(s.bulkExit, id);
  const ran = run !== undefined && runState(run) === "paid"
    ? run.lines.filter((l) => l.employeeId === id).map((l) => l.amount)
    : [];
  return [...paymentsOf(s.bulkExit, id).map((p) => p.amount), ...ran];
}

export interface Balance { value: BalanceDue; trace: TraceLine[] }

export function balanceOf(s: S, l: Leaver): Balance {
  return balanceDue(fils(BigInt(l.due)), paidOf(s, l.employeeId)
    .map((n) => fils(BigInt(n))));
}

/** The balance a run line pays: the settlement less the payments at
 * exit (frozen once the person is in a run). */
export function lineBalance(s: S, l: Leaver): Balance {
  return balanceDue(fils(BigInt(l.due)), paymentsOf(s.bulkExit,
    l.employeeId).map((p) => fils(BigInt(p.amount))));
}

/**
 * Left without full pay: something was recorded as paid, less than
 * the settlement, and no run holds the person yet.
 */
export function owedOf(c: DemoCompany, s: S): (Leaver & Balance)[] {
  return leaversOf(c, s).map((l) => ({ ...l, ...balanceOf(s, l) }))
    .filter((x) => x.value.state === "due" && x.value.paid > 0n &&
      runOf(s.bulkExit, x.employeeId) === undefined);
}
