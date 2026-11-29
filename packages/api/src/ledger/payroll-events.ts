import type { Payslip, PayslipLine } from "@payroll/contract";
import type { PostingGroup, PostingTerm } from "@payroll/engine";
import type { Db } from "../db/db";
import { parseAed } from "../db/money";
import type { HandlerDeps } from "../deps";
import { periodBounds } from "../leave/days";
import { payslipsOfRun } from "../payroll/payslips";
import {
  companyKeyOf,
  payloadOf,
  writePostingEvent,
  type EventPayload,
} from "./outbox";

/**
 * The pay stream's source side (spec 3.6, Appendix B). What the API's
 * pay run has is gross earnings by component and the salary net; there
 * are no deduction, employer-cost or held-net lines yet (the run lists
 * them as not computed), so the adapter emits only what exists and the
 * rule drops the zero terms. Reimbursements are outside gross and
 * outside the net pay file: they never reach 2110 here (they post from
 * the claim, Appendix B).
 */
type Terms = Partial<Record<PostingTerm, bigint>>;

/** A component's term: by pay bucket, one-offs to other pay. */
export function termOf(l: Pick<PayslipLine, "kind" | "sifBucket">)
  : PostingTerm {
  if (l.kind === "one-off") return "earnings.other-pay";
  switch (l.sifBucket) {
    case "fixed": return "earnings.basic";
    case "housing":
    case "conveyance": return "earnings.housing-transport";
    case "overtime": return "earnings.overtime";
    case "leaveEncashment": return "earnings.other-pay";
    default: return "earnings.other-allowances";
  }
}

const add = (t: Terms, k: PostingTerm, v: bigint): void => {
  t[k] = (t[k] ?? 0n) + v;
};

function slipTerms(p: Payslip): Terms {
  const t: Terms = {};
  for (const l of p.lines) add(t, termOf(l), parseAed(l.amount));
  add(t, "net.file", parseAed(p.salaryNet));
  return t;
}

const sum = (into: Terms, from: Terms): void => {
  for (const [k, v] of Object.entries(from)) {
    add(into, k as PostingTerm, v ?? 0n);
  }
};

const wire = (t: Terms): Record<string, string> => Object.fromEntries(
  Object.entries(t).map(([k, v]) => [k, (v ?? 0n).toString()]));

/** Pay by department; the company group carries the liabilities. */
export function payRunPayload(slips: readonly Payslip[],
  deptOf: ReadonlyMap<string, string | null>): EventPayload {
  const byDept = new Map<string | null, { headcount: number;
    terms: Terms }>();
  const company: Terms = {};
  const employees: { ref: string; terms: Record<string, string> }[] = [];
  for (const p of slips) {
    const t = slipTerms(p);
    const earn: Terms = {};
    for (const [k, v] of Object.entries(t)) {
      if (k.startsWith("earnings.")) add(earn, k as PostingTerm, v ?? 0n);
      else add(company, k as PostingTerm, v ?? 0n);
    }
    const d = deptOf.get(p.employeeId) ?? null;
    const g = byDept.get(d) ?? { headcount: 0, terms: {} };
    g.headcount += 1;
    sum(g.terms, earn);
    byDept.set(d, g);
    employees.push({ ref: p.employeeId, terms: wire(t) });
  }
  const groups: PostingGroup[] = [...byDept.entries()].map(([department,
    g]) => ({ department, headcount: g.headcount, terms: g.terms }));
  groups.push({ department: null, headcount: slips.length,
    terms: company });
  return payloadOf(groups, { employees });
}

/** Gratuity and leave pay of the run's leavers, in the control accounts. */
export function settlementPayload(slips: readonly Payslip[])
  : EventPayload | null {
  const total: Terms = {};
  const employees: { ref: string; terms: Record<string, string> }[] = [];
  for (const p of slips) {
    const s = p.settlement;
    if (s === null || s.status !== "computed" || s.outcome !== "paid") {
      continue;
    }
    const t: Terms = { "settlement.gratuity": parseAed(s.gratuity),
      "settlement.leave": parseAed(s.leavePay),
      "settlement.net": parseAed(s.total) };
    sum(total, t);
    employees.push({ ref: p.employeeId, terms: wire(t) });
  }
  if (employees.length === 0) return null;
  return payloadOf([{ department: null, headcount: employees.length,
    terms: total }], { employees });
}

/** The one active entity of the company, or null (none, or several). */
export async function payrollEntity(tx: Db, companyId: string)
  : Promise<string | null> {
  const rows = await tx.query<{ id: string }>(
    `SELECT id FROM ledger_entities WHERE company_id = $1 AND active`,
    [companyId]);
  return rows.length === 1 ? rows[0]!.id : null;
}

export interface ApprovedRun {
  id: string;
  year: number;
  month: number;
  createdBy: string;
  approvedBy: string;
}

/**
 * Called by `approvePayRun` in its own transaction: writes the pay-run
 * event, and the final-settlement event when the run has leavers with
 * a paid settlement. Nothing is written when finance has no entity (or
 * more than one: the entity for pay is a setting that is not built, so
 * the events wait to be queued by hand). Never posts: the worker does.
 */
export async function queuePayRunPosting(tx: Db, deps: HandlerDeps,
  companyId: string, run: ApprovedRun, at: string): Promise<void> {
  const entityId = await payrollEntity(tx, companyId);
  if (entityId === null) return;
  const slips = await payslipsOfRun(tx, deps, companyId, run.id);
  const depts = await tx.query<{ id: string; department_id: string | null }>(
    `SELECT id, department_id FROM employees WHERE company_id = $1`,
    [companyId]);
  const deptOf = new Map(depts.map((d) => [d.id, d.department_id]));
  const key = await companyKeyOf(tx, deps, companyId);
  const base = { companyId, entityId, sourceId: run.id, revision: 1,
    entryDate: periodBounds({ year: run.year, month: run.month }).last,
    preparedBy: run.createdBy, signedOffBy: run.approvedBy, at,
    newId: deps.newId };
  await writePostingEvent(tx, key, { ...base, sourceType: "pay-run",
    event: "pay-run", payload: payRunPayload(slips, deptOf) });
  const settle = settlementPayload(slips);
  if (settle !== null) {
    await writePostingEvent(tx, key, { ...base,
      sourceType: "final-settlement", event: "final-settlement",
      payload: settle });
  }
}
