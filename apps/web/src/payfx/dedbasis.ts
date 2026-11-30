import {
  employedIn,
  type DemoCompany,
  type DemoEmployee,
  type DemoPayslip,
} from "@payroll/demo-data";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  deductionByBasis,
  fils,
  type DeductionBasis,
  type Fils,
  type Payslip,
  type PayslipInput,
  type TraceLine,
} from "@payroll/engine";
import { payslipWithoutPension } from "@payroll/demo-data";
import {
  isCurrent,
  KIND_TYPE,
  type DedPolicy,
  type DedType,
} from "../dedbasis/model";

/**
 * Deduction basis in the run month's payslips (PAY-032). Each non-statutory
 * deduction line of the October run is asked again under the company's
 * policy for its type: a percentage of the basic, the gross or the net
 * before this deduction (`deductionByBasis`), and the payslip is worked
 * out again so the Article 25 caps decide what is taken. With every type
 * "current" no row changes and no payslip is touched.
 */
export interface DedRow {
  employeeId: string;
  type: DedType;
  ref: string;
  label: string;
  /** The deduction as the run has it today. */
  takenBefore: Fils;
  /** The basis the policy names, or null while the type is current. */
  basis: DeductionBasis | null;
  base: Fils;
  bps: number;
  /** What the policy asks for (before the caps). */
  asked: Fils;
  takenAfter: Fils;
  deferred: Fils;
  before: Payslip;
  after: Payslip;
  netBefore: Fils;
  netAfter: Fils;
  trace: TraceLine[];
}

export interface DedRun {
  month: string;
  rows: DedRow[];
  netBefore: Fils;
  netAfter: Fils;
  scope: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

const slipOf = (e: DemoEmployee, input: PayslipInput) =>
  e.workerClass === "uae-national" ? payslipWithoutPension(input)
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS);

const refOf = (traceId: string): string =>
  traceId.slice(traceId.indexOf("#") + 1);

/** The input with one request or loan asked as `amount` from `basis`.
 * The engine takes no request of nothing: a 0% share drops the line. */
function reasked(input: PayslipInput, ref: string, amount: Fils,
  basis: DeductionBasis): PayslipInput {
  const keep = (r: { ref: string }): boolean =>
    r.ref !== ref || amount > 0n;
  return { ...input,
    deductions: input.deductions.filter(keep).map((r) => r.ref !== ref
      ? r : { ...r, amount, basis }),
    loans: input.loans.filter(keep).map((l) => l.ref !== ref ? l
      : { ...l, instalment: amount, basis }) };
}

function rowOf(c: DemoCompany, ps: DemoPayslip,
  policy: DedPolicy): DedRow[] {
  const e = c.employees.find((x) => x.id === ps.employeeId)!;
  const out: DedRow[] = [];
  for (const line of ps.payslip.deductions) {
    const type = KIND_TYPE[line.kind];
    if (type === null) continue;
    const ref = refOf(line.traceId);
    const p = policy[type];
    const b = ps.payslip;
    const basic = sum(b.earnings.filter((l) => l.kind === "basic")
      .map((l) => l.amount));
    const others = fils(b.totalDeductions - line.amount);
    const figures = { basic, gross: b.gross,
      net: fils(b.gross - others) };
    if (isCurrent(p)) {
      out.push({ employeeId: e.id, type, ref, label: line.label,
        takenBefore: line.amount, basis: null, base: fils(0n), bps: 0,
        asked: line.amount, takenAfter: line.amount,
        deferred: fils(0n), before: b, after: b, netBefore: b.net,
        netAfter: b.net, trace: [] });
      continue;
    }
    const basis = p.basis as DeductionBasis;
    const r = deductionByBasis({ kind: line.kind, ref, basis, figures,
      rule: { type: "percent", bps: BigInt(p.bps) } });
    const t = slipOf(e, reasked(ps.input, ref, r.amount, basis));
    const after = t.value;
    const mine = after.deductions.find((l) => l.traceId === line.traceId);
    const taken = mine?.amount ?? fils(0n);
    out.push({ employeeId: e.id, type, ref, label: line.label,
      takenBefore: line.amount, basis, base: r.base, bps: p.bps,
      asked: r.amount, takenAfter: taken,
      deferred: sum(after.deferred.filter((d) => d.ref === ref)
        .map((d) => d.deferred)), before: b, after, netBefore: b.net,
      netAfter: after.net,
      trace: [r.trace, ...t.trace.filter((l) =>
        l.id.startsWith("cap.") || l.id === line.traceId)] });
  }
  return out;
}

/** The run month's deduction lines under the policy, person by person.
 * Only people with a non-statutory deduction are listed. */
export function dedbasisRunOf(c: DemoCompany, policy: DedPolicy): DedRun {
  const rows: DedRow[] = [];
  for (const ps of c.payRun.payslips) {
    const e = c.employees.find((x) => x.id === ps.employeeId);
    if (e === undefined || !employedIn(e, c.payRun.year, c.payRun.month)) {
      continue;
    }
    rows.push(...rowOf(c, ps, policy));
  }
  return { month: `${MONTHS[c.payRun.month - 1]} ${c.payRun.year}`, rows,
    netBefore: sum(rows.map((r) => r.netBefore)),
    netAfter: sum(rows.map((r) => r.netAfter)), scope: c.rulesScope };
}

