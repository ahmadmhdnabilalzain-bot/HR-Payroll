import {
  COMPARE_LINES,
  type CompareLine,
  type CompareLineKey,
  type EmployeeComparison,
} from "@payroll/contract";
import type {
  Fils,
  PayrollPacks,
  Payslip,
  PayslipLine,
  TraceLine,
  Traced,
} from "@payroll/engine";
import { toMoney } from "../db/money";
import { causeFor, isEarningLine, type CauseCtx } from "./causes";

/** One row of the customer's payroll results (amounts in fils). */
export interface TheirRow {
  employeeNumber: string;
  values: Partial<Record<CompareLineKey, Fils>>;
}

type Lines = PayslipLine[];

const EARN_KIND: Partial<Record<CompareLineKey, string[]>> = {
  basic: ["basic"], housing: ["housing"], conveyance: ["conveyance"],
  medical: ["medical"], passage: ["passage"], otherAllowances: ["other"],
  overtime: ["overtime", "rest-day", "holiday"],
};

const pick = (ls: Lines, kinds: string[]) =>
  ls.filter((l) => kinds.includes(l.kind));
const total = (ls: Lines) => ls.reduce((s, l) => s + l.amount, 0n);

/** Our amount and the trace ids behind it, per compared line. */
function ourLine(p: Payslip, line: CompareLineKey)
  : { amount: bigint; ids: string[] } {
  const kinds = EARN_KIND[line];
  if (kinds !== undefined) {
    const ls = pick(p.earnings, kinds);
    return { amount: total(ls), ids: ls.map((l) => l.traceId) };
  }
  if (line === "gpssaEmployee") {
    const ls = pick(p.deductions, ["gpssa"]);
    return { amount: total(ls), ids: ls.map((l) => l.traceId) };
  }
  if (line === "gross") return { amount: p.gross, ids: ["earn.gross"] };
  if (line === "net") return { amount: p.net, ids: ["pay.net"] };
  return { amount: p.totalDeductions, ids: ["ded.total"] };
}

/** Signed fils to `-12.34` (SignedMoney). */
export function toSignedMoney(f: bigint): string {
  return f < 0n ? `-${toMoney(-f as Fils)}` : toMoney(f as Fils);
}

function diffs(theirs: TheirRow, p: Payslip) {
  const out = new Map<CompareLineKey, { t: bigint; o: bigint; d: bigint;
    ids: string[] }>();
  for (const line of COMPARE_LINES) {
    const t = theirs.values[line];
    if (t === undefined) continue;
    const o = ourLine(p, line);
    out.set(line, { t, o: o.amount, d: t - o.amount, ids: o.ids });
  }
  return out;
}

/**
 * Pure: every line the file has a value for, compared with our
 * payslip; `matched` only when every compared line is an exact match.
 */
export function compareEmployee(theirs: TheirRow, ours: Traced<Payslip>,
  o: { partialMonth: boolean; toleranceFils: number;
    packs?: PayrollPacks }): EmployeeComparison {
  const ds = diffs(theirs, ours.value);
  const earn = [...ds].filter(([k]) => isEarningLine(k))
    .reduce((s, [, v]) => s + v.d, 0n);
  const dedDiff = ds.get("totalDeductions")?.d ?? 0n;
  const byId = new Map(ours.trace.map((l) => [l.id, l]));
  const lines: CompareLine[] = [...ds].map(([line, v]) => {
    const ctx: CauseCtx = { toleranceFils: o.toleranceFils,
      partialMonth: o.partialMonth, earningDiffSum: earn,
      allDiffSum: earn - dedDiff, ours: v.o, theirs: v.t, packs: o.packs,
      traceFor: () => v.ids.map((id) => byId.get(id))
        .filter((x): x is TraceLine => x !== undefined) };
    return { line, theirs: toMoney(v.t as Fils), ours: toMoney(v.o as Fils),
      diff: toSignedMoney(v.d), ...causeFor(line, v.d, ctx) };
  });
  const matched = lines.length > 0 && lines.every((l) => l.cause === "match");
  return { employeeNumber: theirs.employeeNumber, employeeId: null,
    employeeName: null, status: matched ? "matched" : "differs",
    notCompared: null, lines, trace: ours.trace };
}
