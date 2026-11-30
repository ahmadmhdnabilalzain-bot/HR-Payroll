import type { PayRunCreate } from "@payroll/contract";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import {
  decideAbsence,
  listUnexplainedAbsences,
} from "../payroll/absence-decisions";
import {
  declineAccountCorrection,
  listAccountCorrections,
  requestAccountCorrection,
  signOffAccountCorrection,
} from "../payroll/account-corrections";
import {
  approvePayRun,
  createPayRun,
  loadRun,
  RUN_SELECT,
  toPayRun,
  toPayRunIn,
  voidPayRun,
  type RunRow,
} from "../payroll/pay-runs";
import {
  cancelPayDeduction,
  createPayDeduction,
  getPayTerms,
  listPayDeductions,
  putPayTerms,
} from "../payroll/pay-records";
import { getPayRunLeaverSettlements } from "../payroll/leaver-run";
import { getPayLeaverSettings, putPayLeaverSettings }
  from "../payroll/leaver-settings";
import { listPayLoanBalances } from "../payroll/loan-balances";
import { getPayRunChain, putPayRunChain, signOffPayRun } from
  "../payroll/chain";
import { withApprovalChain } from "../payroll/chain-store";
import {
  getPayGroupChain,
  listPayGroupChains,
  putPayGroupChain,
} from "../payroll/chain-groups";
import { getPayrollPolicy, putPayrollPolicy } from "../payroll/policy-store";
import { myPayslips, payslipFor, payslipsOfRun } from "../payroll/payslips";
import { wpsRouteOf } from "../tenant/wps-route";

type IdCtx = ReqCtx<unknown, unknown, { id: string }>;
const co = (ctx: ReqCtx) => ctx.tenant!.companyId;

export function registerPayRunRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "createPayRun", (ctx: ReqCtx<PayRunCreate, unknown,
    unknown, { "idempotency-key": string }>) =>
    createPayRun(ctx, ctx.headers["idempotency-key"]));
  register(app, deps, "listPayRuns", async (ctx) => {
    const route = await wpsRouteOf(ctx.tx, co(ctx));
    const rows = await ctx.tx.query<RunRow>(`${RUN_SELECT}
      WHERE r.company_id = $1
      ORDER BY r.year DESC, r.month DESC, r.created_at DESC, r.id`,
    [co(ctx)]);
    return { items: await withApprovalChain(ctx.tx, rows, (r, chain) =>
      toPayRun(r, route, chain)) };
  });
  register(app, deps, "getPayRun", async (ctx: IdCtx) =>
    toPayRunIn(ctx.tx, await loadRun(ctx.tx, co(ctx), ctx.params.id)));
  register(app, deps, "listPayRunPayslips", async (ctx: IdCtx) => {
    const r = await loadRun(ctx.tx, co(ctx), ctx.params.id);
    return { items: await payslipsOfRun(ctx.tx, ctx.deps, co(ctx), r.id) };
  });
  register(app, deps, "voidPayRun", voidPayRun);
  register(app, deps, "approvePayRun", approvePayRun);
  register(app, deps, "getPayRunChain", getPayRunChain);
  register(app, deps, "putPayRunChain", putPayRunChain);
  register(app, deps, "signOffPayRun", signOffPayRun);
  register(app, deps, "listPayGroupChains", listPayGroupChains);
  register(app, deps, "getPayGroupChain", getPayGroupChain);
  register(app, deps, "putPayGroupChain", putPayGroupChain);
  register(app, deps, "requestAccountCorrection", requestAccountCorrection);
  register(app, deps, "listAccountCorrections", listAccountCorrections);
  register(app, deps, "signOffAccountCorrection", signOffAccountCorrection);
  register(app, deps, "declineAccountCorrection", declineAccountCorrection);
  register(app, deps, "listUnexplainedAbsences", listUnexplainedAbsences);
  register(app, deps, "decideAbsence", decideAbsence);
  register(app, deps, "getPayrollPolicy", getPayrollPolicy);
  register(app, deps, "putPayrollPolicy", putPayrollPolicy);
  register(app, deps, "getPayTerms", getPayTerms);
  register(app, deps, "putPayTerms", putPayTerms);
  register(app, deps, "listPayDeductions", listPayDeductions);
  register(app, deps, "createPayDeduction", createPayDeduction);
  register(app, deps, "cancelPayDeduction", cancelPayDeduction);
  register(app, deps, "getPayLeaverSettings", getPayLeaverSettings);
  register(app, deps, "putPayLeaverSettings", putPayLeaverSettings);
  register(app, deps, "listPayLoanBalances", listPayLoanBalances);
  register(app, deps, "getPayRunLeaverSettlements",
    getPayRunLeaverSettlements);
  register(app, deps, "listMyPayslips", async (ctx) => ({
    items: await myPayslips(ctx.tx, ctx.deps, ctx.tenant!) }));
  register(app, deps, "getPayslip", (ctx: IdCtx) =>
    payslipFor(ctx.tx, ctx.deps, ctx.tenant!, ctx.params.id));
}
