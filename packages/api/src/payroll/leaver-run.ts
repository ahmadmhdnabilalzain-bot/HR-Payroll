import type {
  LeaverSettlementLine,
  PayRunLeaverSettlements,
} from "@payroll/contract";
import { fils, parseAed } from "@payroll/engine";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { signedOffAccounts } from "./account-corrections";
import { leaverNet, settlementHasAccount, takenByRef }
  from "./leaver-settlement";
import { withCorrections } from "./payee-account";
import { loadRun } from "./pay-runs";
import { inputsOf } from "./run-input";
import { payslipsOfRun } from "./payslips";
import { openSnapshot } from "./snapshot";

/**
 * A run's leavers and what each is owed (LEDGER 24ap, 24av): the
 * settlement as the payslip states it, the loan balance and deductions
 * left after the month's takes, the net, and whether it is in the salary
 * file. Read from the run's own stored snapshot and payslips; the run,
 * its totals and its gross are not touched. A leaver with no usable
 * account is held, like any other held payee.
 */
export async function getPayRunLeaverSettlements(
  ctx: ReqCtx<unknown, unknown, { id: string }>)
  : Promise<PayRunLeaverSettlements> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id);
  const snap = await openSnapshot(tx, deps, c, run.id, run.snapshot_enc);
  const on = snap.settlementInFile === true;
  const effective = withCorrections(snap.employees,
    (await signedOffAccounts(tx, deps, c, run.id)).accounts);
  const emp = new Map(effective.map((e) => [e.employeeId, e]));
  let file = 0n;
  let held = 0n;
  const items: LeaverSettlementLine[] = [];
  for (const p of await payslipsOfRun(tx, deps, c, run.id)) {
    const s = p.settlement;
    const e = emp.get(p.employeeId);
    if (s === null || s === undefined || e === undefined) continue;
    const n = s.status === "computed"
      ? leaverNet(parseAed(s.total), inputsOf(e), takenByRef(p)) : null;
    const net = n?.net ?? 0n;
    const usable = settlementHasAccount(e);
    const inFile = on && usable && net > 0n;
    if (inFile) file += net;
    else if (on && net > 0n) held += net;
    items.push({ employeeId: p.employeeId, employeeName: p.employeeName,
      status: s.status,
      gratuity: s.status === "computed" ? s.gratuity : "0.00",
      leavePay: s.status === "computed" ? s.leavePay : "0.00",
      total: s.status === "computed" ? s.total : "0.00",
      loanBalanceOwed: toMoney(fils(n?.loanOwed ?? 0n)),
      deductionsOwed: toMoney(fils(n?.deductionsOwed ?? 0n)),
      net: toMoney(fils(net)), unrecovered: toMoney(fils(n?.unrecovered
        ?? 0n)), inFile,
      heldReason: !on ? "not-in-file-setting"
        : usable ? null : "no-payment-account" });
  }
  return { settlementInFile: on, items, fileTotal: toMoney(fils(file)),
    heldTotal: toMoney(fils(held)) };
}
