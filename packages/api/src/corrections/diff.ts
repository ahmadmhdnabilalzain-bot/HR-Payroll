import type { Payslip } from "@payroll/contract";
import { fils, parseAed, type Fils } from "@payroll/engine";
import type { ComputedPayslip } from "../payroll/compute";

/**
 * Pure: the difference between each employee's current payslip and
 * the corrected one (Plan 11 Task 7). `delta = after - before`; lines
 * are matched by code. A negative delta is an overpayment: it is
 * reported, never deducted.
 */
export interface SlipFacts {
  employeeId: string;
  employeeName: string;
  lines: { code: string; amount: Fils }[];
  gross: Fils;
  net: Fils;
  settlementTotal: Fils | null;
}

export interface DiffRow {
  employeeId: string;
  employeeName: string;
  before: { gross: Fils; net: Fils };
  after: { gross: Fils; net: Fils };
  lines: { code: string; before: Fils | null; after: Fils | null;
    delta: Fils }[];
  settlementDelta: Fils | null;
}

export function fromWire(p: Payslip): SlipFacts {
  const s = p.settlement;
  return { employeeId: p.employeeId, employeeName: p.employeeName,
    lines: p.lines.map((l) => ({ code: l.code, amount: parseAed(l.amount) })),
    gross: parseAed(p.gross), net: parseAed(p.net),
    settlementTotal: s !== null && s.status === "computed"
      ? parseAed(s.total) : null };
}

export function fromComputed(p: ComputedPayslip): SlipFacts {
  const s = p.settlement;
  return { employeeId: p.employeeId, employeeName: p.employeeName,
    lines: p.lines.map((l) => ({ code: l.code, amount: l.amount })),
    gross: p.gross, net: p.net,
    settlementTotal: s !== null && s.status === "computed" ? s.total : null };
}

function lineDiff(b: SlipFacts, a: SlipFacts): DiffRow["lines"] {
  const before = new Map(b.lines.map((l) => [l.code, l.amount]));
  const after = new Map(a.lines.map((l) => [l.code, l.amount]));
  const codes = [...new Set([...before.keys(), ...after.keys()])];
  return codes.flatMap((code) => {
    const x = before.get(code) ?? null;
    const y = after.get(code) ?? null;
    const delta = fils((y ?? 0n) - (x ?? 0n));
    return x === y ? [] : [{ code, before: x, after: y, delta }];
  });
}

function settlementDelta(b: SlipFacts, a: SlipFacts): Fils | null {
  if (b.settlementTotal === null && a.settlementTotal === null) return null;
  return fils((a.settlementTotal ?? 0n) - (b.settlementTotal ?? 0n));
}

export function diffPayslips(before: SlipFacts[], after: SlipFacts[])
  : { rows: DiffRow[]; unchanged: string[] } {
  const prior = new Map(before.map((p) => [p.employeeId, p]));
  const rows: DiffRow[] = [];
  const unchanged: string[] = [];
  for (const a of after) {
    const b = prior.get(a.employeeId);
    if (b === undefined) continue;
    const lines = lineDiff(b, a);
    const sd = settlementDelta(b, a);
    if (lines.length === 0 && a.gross === b.gross && a.net === b.net &&
      (sd === null || sd === 0n)) {
      unchanged.push(a.employeeId);
      continue;
    }
    rows.push({ employeeId: a.employeeId, employeeName: a.employeeName,
      before: { gross: b.gross, net: b.net },
      after: { gross: a.gross, net: a.net }, lines, settlementDelta: sd });
  }
  return { rows, unchanged };
}
