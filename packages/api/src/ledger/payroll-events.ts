import type { Payslip, PayslipLine } from "@payroll/contract";
import {
  settleAgainstProvision,
  type Balance,
  type PostingGroup,
  type PostingTerm,
} from "@payroll/engine";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { parseAed } from "../db/money";
import type { HandlerDeps } from "../deps";
import { periodBounds } from "../leave/days";
import { payslipsOfRun } from "../payroll/payslips";
import { heldBalances, recordRelease } from "./accrual-store";
import { lockHead } from "./journal-post";
import {
  companyKeyOf,
  payloadOf,
  writePostingEvent,
  type EventPayload,
} from "./outbox";

/**
 * The pay stream's source side (spec 3.6, Appendix B). A payslip gives
 * gross earnings by component, what came off pay (`deductions`), the
 * salary net, and whether the payee is held out of the file
 * (`heldFromFile`). Gross is debited; the credits are the file net
 * (2110) or, for a held payee, the held net (2115), plus each
 * deduction in its own term, so a run balances (LEDGER 24bg). There is
 * no employer-cost line yet. Reimbursements are outside gross and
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

/**
 * Where a deduction is credited. The employee's pension share is a
 * social security payable; a loan instalment (and a recovered
 * overpayment, an advance) reduces staff loans and advances; a
 * violation or damage charge reduces fines and charges to recover; a
 * court debt or scheme amount is held for a third party (other
 * deductions payable). An unknown kind goes to other deductions
 * payable, never dropped, so the journal still balances.
 */
export function deductionTerm(kind: string): PostingTerm {
  switch (kind) {
    case "gpssa": return "social.security";
    case "loan":
    case "overpayment": return "deduction.loan";
    case "violation":
    case "damage": return "deduction.fine";
    default: return "deduction.other";
  }
}

const add = (t: Terms, k: PostingTerm, v: bigint): void => {
  t[k] = (t[k] ?? 0n) + v;
};

function slipTerms(p: Payslip): Terms {
  const t: Terms = {};
  for (const l of p.lines) add(t, termOf(l), parseAed(l.amount));
  for (const d of p.deductions ?? []) {
    add(t, deductionTerm(d.kind), parseAed(d.amount));
  }
  const held = p.heldFromFile !== null && p.heldFromFile !== undefined;
  add(t, held ? "net.held" : "net.file", parseAed(p.salaryNet));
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

/**
 * A leaver is owed something when the computed settlement has an
 * amount. Leave pay is owed whatever the gratuity outcome (a UAE
 * national, or a leaver under the minimum service, still gets the cash
 * value of unused leave: Decree-Law 33 of 2021 Art 29(9) and
 * Executive Regulation Art 19(2); the research note, section 6), so
 * the gate is the amount and never the gratuity outcome (LEDGER 24bo).
 */
export function owesSettlement(s: Payslip["settlement"] | undefined)
  : s is NonNullable<Payslip["settlement"]> & { status: "computed" } {
  return s !== null && s !== undefined && s.status === "computed" &&
    parseAed(s.total) > 0n;
}

/**
 * Gratuity and leave pay of the run's leavers, in the control accounts.
 * `held` is the provision each leaver has built up: the settlement
 * clears it first, so the journal releases what was held (2210, 2220)
 * and expenses only the difference. With nothing held the terms say so
 * and the journal is the same as before the provision existed.
 */
export function settlementPayload(slips: readonly Payslip[],
  held: ReadonlyMap<string, Balance> = new Map()): EventPayload | null {
  const total: Terms = {};
  const employees: { ref: string; terms: Record<string, string> }[] = [];
  for (const p of slips) {
    const s = p.settlement;
    if (!owesSettlement(s)) continue;
    const gratuity = parseAed(s.gratuity);
    const leave = parseAed(s.leavePay);
    const r = settleAgainstProvision(gratuity, leave,
      held.get(p.employeeId) ?? { gratuity: 0n, leave: 0n });
    const t: Terms = { "settlement.gratuity": gratuity,
      "settlement.leave": leave, "settlement.net": parseAed(s.total),
      "provision.gratuity-held": r.gratuityHeld,
      "provision.leave-held": r.leaveHeld,
      "settlement.gratuity-short": r.gratuityShort,
      "settlement.gratuity-over": r.gratuityOver,
      "settlement.leave-short": r.leaveShort,
      "settlement.leave-over": r.leaveOver };
    sum(total, t);
    employees.push({ ref: p.employeeId, terms: wire(t) });
  }
  if (employees.length === 0) return null;
  return payloadOf([{ department: null, headcount: employees.length,
    terms: total }], { employees });
}

/**
 * The settlement payload of a run with the leavers' provision taken
 * and recorded, in the approving transaction. The entity head is
 * locked first, so a month end booking at the same moment either sees
 * the release or is seen by it.
 */
export async function settlementWithProvision(tx: Db, key: CompanyKey,
  e: { companyId: string; entityId: string; runId: string; at: string;
    newId: () => string }, slips: readonly Payslip[])
  : Promise<EventPayload | null> {
  await lockHead(tx, e.companyId, e.entityId);
  const book = await heldBalances(tx, key, e.companyId, e.entityId);
  const settled = new Set(slips.filter((p) => owesSettlement(p.settlement))
    .map((p) => p.employeeId));
  const held = new Map([...book.people].filter(([ref, b]) =>
    settled.has(ref) && (b.gratuity > 0n || b.leave > 0n)));
  const payload = settlementPayload(slips, held);
  if (payload !== null && book.runId !== null && held.size > 0) {
    await recordRelease(tx, key, { companyId: e.companyId,
      entityId: e.entityId, sourceId: e.runId, runId: book.runId,
      released: held, at: e.at, newId: e.newId });
  }
  return payload;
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
  const settle = await settlementWithProvision(tx, key, { companyId,
    entityId, runId: run.id, at, newId: deps.newId }, slips);
  if (settle !== null) {
    await writePostingEvent(tx, key, { ...base,
      sourceType: "final-settlement", event: "final-settlement",
      payload: settle });
  }
}
