import type { Fils } from "@payroll/engine";
import type { BranchPay, TieOut } from "../demo/data/shifts-types";
import type { DemoData } from "../demo/data/types";
import type { ShiftsView } from "./model";

/**
 * The branch figures the pay and report screens read. Every amount is
 * a piece of the one company run (`tie` says so line by line); the
 * report figures add the roster's planned extra pay (engine day sheet
 * and payslip) beside what October paid.
 */
export interface BranchRow { id: string; name: string; costCentre: string;
  pay: BranchPay }

export interface Figures {
  rows: BranchRow[];
  totals: { gross: Fils; extra: Fils; net: Fils; file: Fils; held: Fils };
  tie: TieOut[];
}

const sum = (xs: readonly bigint[]): Fils => xs.reduce((n, x) => n + x,
  0n) as Fils;

export function branchFigures(d: DemoData, _v: ShiftsView): Figures {
  const pay = d.shifts.pay.branches();
  const rows = d.shifts.branches.map((b): BranchRow => ({ id: b.id,
    name: b.name, costCentre: b.costCentre,
    pay: pay.find((x) => x.branchId === b.id)! }));
  const t = (f: (p: BranchPay) => Fils): Fils => sum(rows.map((r) =>
    f(r.pay)));
  return { rows, totals: { gross: t((p) => p.gross),
    extra: t((p) => p.extra), net: t((p) => p.net), file: t((p) => p.file),
    held: t((p) => p.held) }, tie: d.shifts.pay.tie() };
}

export interface ReportRows {
  budget: { id: string; name: string; budget: Fils; cost: Fils; diff: Fils;
    used: number }[];
  overtime: { id: string; name: string; paid: Fils; planned: Fils;
    minutes: number; restDays: number }[];
  coverage: { id: string; name: string; hours: number; gap: number;
    over: number; pct: number; extra: Fils }[];
}

const memo = new WeakMap<ShiftsView, ReportRows>();

export function reportRows(d: DemoData, v: ShiftsView): ReportRows {
  const hit = memo.get(v);
  if (hit !== undefined) return hit;
  const f = branchFigures(d, v);
  const alloc = d.shifts.pay.allocate(v.loans);
  const planned = d.shifts.branches.map((b) => {
    const mine = d.shifts.people.filter((p) => p.branchId === b.id)
      .map((p) => d.shifts.lib.extraPay(p.id, v.rows.find((r) =>
        r.employeeId === p.id)!.cells));
    return { id: b.id, amount: sum(mine.map((x) => x.amount)),
      minutes: mine.reduce((n, x) => n + x.overtimeMinutes, 0),
      restDays: mine.reduce((n, x) => n + x.restDays + x.holidayDays, 0) };
  });
  const out: ReportRows = {
    budget: f.rows.map((r) => {
      const budget = d.shifts.pay.budgetOf(r.pay.gross);
      const cost = alloc.find((a) => a.branchId === r.id)!.cost;
      return { id: r.id, name: r.name, budget, cost,
        diff: (budget - cost) as Fils,
        used: Number(cost * 1000n / budget) / 10 };
    }),
    overtime: f.rows.map((r) => {
      const p = planned.find((x) => x.id === r.id)!;
      return { id: r.id, name: r.name, paid: r.pay.extra,
        planned: p.amount, minutes: p.minutes, restDays: p.restDays };
    }),
    coverage: f.rows.map((r) => {
      const rules = new Set(d.shifts.rules.filter((x) => x.branchId ===
        r.id).map((x) => x.id));
      const cells = v.grid.filter((c) => rules.has(c.ruleId));
      const gap = cells.filter((c) => c.status === "gap").length;
      return { id: r.id, name: r.name, hours: cells.length, gap,
        over: cells.filter((c) => c.status === "over").length,
        pct: cells.length === 0 ? 100 : Math.round((cells.length - gap) *
          100 / cells.length),
        extra: planned.find((x) => x.id === r.id)!.amount };
    }),
  };
  memo.set(v, out);
  return out;
}
