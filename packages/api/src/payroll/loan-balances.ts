import type {
  PayLoanBalance,
  PayLoanBalanceList,
  PayLoanBalanceQuery,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { amountOpener, type AmountRow } from "./deduction-seal";

/**
 * The running balance of each loan (LEDGER 24av): the principal less
 * what approved runs took, run by run. A loan the instalments have
 * paid off is `settled`; a cancelled one keeps what was taken. Pure
 * reading of `pay_deductions` and `pay_deduction_takes`.
 */
interface LoanRow extends AmountRow {
  employee_id: string;
  ref: string;
  status: "open" | "cancelled";
  created_at: string;
}

interface TakeRow { deduction_id: string; pay_run_id: string;
  year: number; month: number; taken_fils: bigint | string }

const money = (n: bigint) => toMoney(fils(n < 0n ? 0n : n));

export function balanceOf(l: { principal: bigint; instalment: bigint;
  id: string; employeeId: string; ref: string;
  status: "open" | "cancelled" }, takes: readonly { payRunId: string;
  year: number; month: number; taken: bigint }[]): PayLoanBalance {
  let running = l.principal;
  const history = takes.map((t) => {
    running -= t.taken;
    return { payRunId: t.payRunId, year: t.year, month: t.month,
      taken: money(t.taken), balanceAfter: money(running) };
  });
  const taken = takes.reduce((n, t) => n + t.taken, 0n);
  const balance = l.principal - taken;
  return { deductionId: l.id, employeeId: l.employeeId, ref: l.ref,
    status: l.status === "cancelled" ? "cancelled"
      : balance <= 0n ? "settled" : "open",
    principal: money(l.principal), instalment: money(l.instalment),
    taken: money(taken), balance: money(balance), history };
}

export async function loanBalances(tx: Db, ctx: ReqCtx<unknown, unknown>,
  employeeId: string | null): Promise<PayLoanBalance[]> {
  const c = ctx.tenant!.companyId;
  const loans = await tx.query<LoanRow>(
    `SELECT id, employee_id, ref, status, created_at, amount_fils,
       instalment_fils, amount_enc, instalment_enc
     FROM pay_deductions WHERE company_id = $1 AND kind = 'loan'
       AND ($2::uuid IS NULL OR employee_id = $2::uuid)
     ORDER BY created_at, id`, [c, employeeId]);
  const takes = await tx.query<TakeRow>(
    `SELECT t.deduction_id, t.pay_run_id, r.year, r.month, t.taken_fils
     FROM pay_deduction_takes t JOIN pay_runs r
       ON r.company_id = t.company_id AND r.id = t.pay_run_id
     WHERE t.company_id = $1 ORDER BY r.year, r.month, t.pay_run_id`,
    [c]);
  const open = await amountOpener(tx, ctx.deps, c);
  return loans.map((l) => {
    const a = open(l);
    return balanceOf({ id: l.id, employeeId: l.employee_id, ref: l.ref,
      status: l.status, principal: a.amount,
      instalment: a.instalment ?? 0n },
    takes.filter((t) => t.deduction_id === l.id).map((t) => ({
      payRunId: t.pay_run_id, year: t.year, month: t.month,
      taken: BigInt(t.taken_fils) })));
  });
}

export async function listPayLoanBalances(
  ctx: ReqCtx<unknown, PayLoanBalanceQuery>): Promise<PayLoanBalanceList> {
  return { items: await loanBalances(ctx.tx, ctx,
    ctx.query.employeeId ?? null) };
}
