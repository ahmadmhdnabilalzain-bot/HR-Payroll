import {
  OTHER_PAY_FILE_STATEMENT,
  type OtherPayDeclineInput,
  type OtherPayment,
  type OtherPayPaymentInput,
  type OtherPayStatementInput,
} from "@payroll/contract";
import { fils, matchStatement, parseAed } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { checkRecentMfa } from "../auth/guard";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import { FileReply, type ReqCtx } from "../http/context";
import { toCsv } from "../http/csv";
import { ApiError } from "../http/errors";
import {
  queueOtherPayAccrual,
  queueOtherPayRelease,
  queueOtherPayStatement,
  type OtherPayPosting,
} from "../ledger/other-pay-events";
import { loadEmployee } from "../people/employees";
import { dubaiDate } from "../time/dubai";
import { mayCarry } from "./chain";
import {
  loadPayment,
  mayReadPay,
  openBody,
  SELECT,
  toWire,
  type OtherRow,
} from "./store";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

const co = (ctx: ReqCtx<any, any, any>) => ctx.tenant!.companyId;

async function wire(ctx: ReqCtx<any, any, any>, id: string)
  : Promise<OtherPayment> {
  const r = (await loadPayment(ctx.tx, co(ctx), id))!;
  return (await toWire(ctx.tx, ctx.deps, co(ctx), [r],
    mayReadPay(ctx.tenant!.role)))[0]!;
}

async function mustLoad(ctx: IdCtx<any>, lock = false): Promise<OtherRow> {
  const r = await loadPayment(ctx.tx, co(ctx), ctx.params.id, lock);
  if (r === null) throw new ApiError("NOT_FOUND");
  return r;
}

export async function listOtherPayments(ctx: ReqCtx)
  : Promise<{ items: OtherPayment[] }> {
  const rows = await ctx.tx.query<OtherRow>(`${SELECT}
    WHERE p.company_id = $1 ORDER BY p.created_at DESC, p.id`,
  [co(ctx)]);
  return { items: await toWire(ctx.tx, ctx.deps, co(ctx), rows,
    mayReadPay(ctx.tenant!.role)) };
}

export async function getOtherPayment(ctx: IdCtx): Promise<OtherPayment> {
  return wire(ctx, (await mustLoad(ctx)).id);
}

interface Signed { step: number; signed_by: string }

const signedOf = (tx: Db, c: string, id: string): Promise<Signed[]> =>
  tx.query<Signed>(`SELECT step, signed_by FROM other_payment_signoffs
    WHERE company_id = $1 AND other_payment_id = $2 ORDER BY step`,
  [c, id]);

/** The posting facts of a payment (the amount is opened here). */
async function postingOf(ctx: ReqCtx<any, any, any>, r: OtherRow,
  signedOffBy: string): Promise<OtherPayPosting> {
  const b = await openBody(ctx.tx, ctx.deps, co(ctx), r);
  return { id: r.id, type: r.type, amount: BigInt(b.amount),
    returnedLine: r.rect_kind === "rejected-line", preparedBy: r.prepared_by,
    signedOffBy };
}

/**
 * Signs the next step. Order of refusals: not a draft (409), already
 * signed an earlier step (403 SOD_VIOLATION), the step is not yours by
 * role or grant (403), the step needs a recent MFA code (403). The last
 * signature signs the payment off and queues its accrual in the same
 * transaction.
 */
export async function signOffOtherPayment(ctx: IdCtx): Promise<OtherPayment> {
  const { tx, deps } = ctx;
  const c = co(ctx);
  const r = await mustLoad(ctx, true);
  if (r.status !== "draft") throw new ApiError("OTHER_PAY_NOT_DRAFT");
  const signed = await signedOf(tx, c, r.id);
  if (signed.some((s) => s.signed_by === ctx.user!.id)) {
    throw new ApiError("SOD_VIOLATION");
  }
  const step = signed.length + 1;
  const def = r.chain[step - 1];
  if (def === undefined) throw new ApiError("OTHER_PAY_NOT_DRAFT");
  if (!(await mayCarry(ctx, def.who))) throw new ApiError("FORBIDDEN");
  if (def.mfaStepUp) {
    if (!ctx.session!.mfa) throw new ApiError("MFA_REQUIRED");
    checkRecentMfa({ user: ctx.user!, session: ctx.session! }, deps.now(),
      deps.mfaRecentMinutes);
  }
  const at = deps.now().toISOString();
  await tx.query(
    `INSERT INTO other_payment_signoffs (company_id, other_payment_id,
       step, signed_by, signed_at) VALUES ($1, $2, $3, $4, $5)`,
    [c, r.id, step, ctx.user!.id, at]);
  const last = step === r.chain.length;
  if (last) {
    await tx.query(
      `UPDATE other_payments SET status = 'signed-off', signed_off_by = $3,
         signed_off_at = $4 WHERE company_id = $1 AND id = $2`,
      [c, r.id, ctx.user!.id, at]);
    await queueOtherPayAccrual(tx, deps, c,
      await postingOf(ctx, r, ctx.user!.id), dubaiDate(deps.now()), at);
  }
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "other-payment.signed-off", entityType: "other-payment",
    entityId: r.id, data: { otherType: r.type, signStep: step,
      signWho: def.who, signOf: r.chain.length,
      status: last ? "signed-off" : "draft", notAPayroll: true } });
  return wire(ctx, r.id);
}

/**
 * Declines at the person's own step: the same role and grant rule as
 * signing, and not by someone who already signed. Terminal.
 */
export async function declineOtherPayment(ctx: IdCtx<OtherPayDeclineInput>)
  : Promise<OtherPayment> {
  const { tx, deps } = ctx;
  const c = co(ctx);
  const r = await mustLoad(ctx, true);
  if (r.status !== "draft") throw new ApiError("OTHER_PAY_NOT_DRAFT");
  const signed = await signedOf(tx, c, r.id);
  if (signed.some((s) => s.signed_by === ctx.user!.id)) {
    throw new ApiError("SOD_VIOLATION");
  }
  const def = r.chain[signed.length];
  if (def === undefined) throw new ApiError("OTHER_PAY_NOT_DRAFT");
  if (!(await mayCarry(ctx, def.who))) throw new ApiError("FORBIDDEN");
  const at = deps.now().toISOString();
  await tx.query(
    `UPDATE other_payments SET status = 'declined', declined_by = $3,
       declined_at = $4, declined_reason = $5
     WHERE company_id = $1 AND id = $2`,
    [c, r.id, ctx.user!.id, at, ctx.body.reason]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "other-payment.declined", entityType: "other-payment",
    entityId: r.id, data: { otherType: r.type, signStep: signed.length + 1,
      status: "declined", notAPayroll: true } });
  return wire(ctx, r.id);
}

/** Voids a draft: only while it is a draft; nothing was posted yet. */
export async function voidOtherPayment(ctx: IdCtx): Promise<OtherPayment> {
  const c = co(ctx);
  const r = await mustLoad(ctx, true);
  if (r.status !== "draft") throw new ApiError("OTHER_PAY_NOT_DRAFT");
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `UPDATE other_payments SET status = 'void', voided_by = $3,
       voided_at = $4 WHERE company_id = $1 AND id = $2`,
    [c, r.id, ctx.user!.id, at]);
  await appendAudit(ctx.tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "other-payment.voided", entityType: "other-payment",
    entityId: r.id, data: { otherType: r.type, status: "void",
      notAPayroll: true } });
  return wire(ctx, r.id);
}

/**
 * Records the payment: the institution's reference, typed by the person
 * who recorded it, who is not the final signer. This records; it does
 * not move money. Queues the release in the same transaction.
 */
export async function recordOtherPayment(ctx: IdCtx<OtherPayPaymentInput>)
  : Promise<OtherPayment> {
  const { tx, deps } = ctx;
  const c = co(ctx);
  const r = await mustLoad(ctx, true);
  if (r.status === "paid") throw new ApiError("OTHER_PAY_ALREADY_PAID");
  if (r.status !== "signed-off") {
    throw new ApiError("OTHER_PAY_NOT_SIGNED_OFF");
  }
  // The person who gave the final signature does not record the payment.
  if (r.signed_off_by === ctx.user!.id) throw new ApiError("SOD_VIOLATION");
  const at = deps.now().toISOString();
  await tx.query(
    `INSERT INTO other_payment_payments (company_id, other_payment_id,
       reference, paid_by, paid_at) VALUES ($1, $2, $3, $4, $5)`,
    [c, r.id, ctx.body.reference, ctx.user!.id, at]);
  await tx.query(
    `UPDATE other_payments SET status = 'paid'
     WHERE company_id = $1 AND id = $2`, [c, r.id]);
  await queueOtherPayRelease(tx, deps, c,
    await postingOf(ctx, r, r.signed_off_by!), dubaiDate(deps.now()), at);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "other-payment.paid", entityType: "other-payment",
    entityId: r.id, data: { otherType: r.type, status: "paid",
      notAPayroll: true } });
  return wire(ctx, r.id);
}

const WHY: Record<string, string> = {
  direction: "the line is not a debit",
  amount: "the amount differs",
  reference: "the reference differs",
};

/**
 * The statement check: the person reads one line off the bank
 * statement; it must be a debit for exactly the payment's fils with the
 * reference the payment was recorded with. Once matched, the pay file's
 * statement-match entry clears 1090 to cash. One match per payment.
 */
export async function attachStatementLine(
  ctx: IdCtx<OtherPayStatementInput>): Promise<OtherPayment> {
  const { tx, deps, body } = ctx;
  const c = co(ctx);
  const r = await mustLoad(ctx, true);
  if (r.status !== "paid") throw new ApiError("OTHER_PAY_NOT_PAID");
  if (r.matched_by !== null) throw new ApiError("OTHER_PAY_ALREADY_MATCHED");
  // The statement is read by someone other than who recorded the payment.
  if (r.paid_by === ctx.user!.id) throw new ApiError("SOD_VIOLATION");
  const b = await openBody(tx, deps, c, r);
  const why = matchStatement({ amount: fils(BigInt(b.amount)),
    reference: r.paid_reference! }, { reference: body.reference,
    amount: parseAed(body.amount), direction: body.direction });
  if (why !== null) {
    throw new ApiError("OTHER_PAY_STATEMENT_MISMATCH",
      `The statement line does not match: ${WHY[why]}`);
  }
  const at = deps.now().toISOString();
  await tx.query(
    `INSERT INTO other_payment_statement_matches (company_id,
       other_payment_id, statement_reference, statement_date, matched_by,
       matched_at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [c, r.id, body.reference, body.date, ctx.user!.id, at]);
  await queueOtherPayStatement(tx, deps, c,
    await postingOf(ctx, r, r.signed_off_by!), body.date, at);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "other-payment.statement-matched", entityType: "other-payment",
    entityId: r.id, data: { otherType: r.type, statementMatched: true,
      notAPayroll: true } });
  return wire(ctx, r.id);
}

/**
 * The payment file: one instruction as plain CSV, labelled "Not a
 * payroll" on its first line. A sample layout, not any institution's
 * format. Given out only once the payment is signed off; every download
 * is audited.
 */
export async function downloadOtherPaymentFile(ctx: IdCtx)
  : Promise<FileReply> {
  const { tx, deps } = ctx;
  const c = co(ctx);
  const r = await mustLoad(ctx);
  if (r.status !== "signed-off" && r.status !== "paid") {
    throw new ApiError("OTHER_PAY_NOT_SIGNED_OFF");
  }
  const b = await openBody(tx, deps, c, r);
  const e = await loadEmployee(tx, deps, c, r.employee_id);
  const text = toCsv(OTHER_PAY_FILE_STATEMENT, ["Reference", "Type",
    "Employee number", "Name", "Account", "Amount AED", "Currency",
    "Original amount", "Rate", "Reason"], [[r.id, r.type, e.number,
    e.fullName, e.bank?.iban ?? "", toMoney(fils(BigInt(b.amount))),
    r.currency, b.original === undefined ? ""
      : toMoney(fils(BigInt(b.original))), r.fx_rate ?? "", r.reason]]);
  await appendAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "other-payment.file-downloaded",
    entityType: "other-payment", entityId: r.id,
    data: { otherType: r.type, notAPayroll: true } });
  return new FileReply(text, `other-payment-${r.id}-not-a-payroll.csv`);
}
