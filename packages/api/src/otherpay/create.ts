import {
  MONEY_MAX_FILS,
  type OtherPayment,
  type OtherPaymentCreate,
  type OtherPayRectKind,
  type OtherPayType,
} from "@payroll/contract";
import { convertToFils, EngineError, parseAed } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import type { ReqCtx } from "../http/context";
import { returnedLineOf } from "./returned-line";
import {
  DEFAULT_OTHER_PAY_CHAIN,
  loadPayment,
  mayReadPay,
  sealBody,
  toWire,
  type Body,
} from "./store";

/**
 * Making an Other payment (LEDGER 24ba, spec 10a). NOT A PAYROLL: a
 * row in `other_payments` and nothing in `pay_runs`. The chain is
 * copied from the company's setting (or the suggested two steps) and
 * the preparer signs step 1, like a pay run. A rectification names an
 * approved run; one for a returned line also needs that run's issued
 * file and is paid for the line's own amount.
 */
export interface RectificationInput {
  employeeId: string;
  /** Fils in the company currency, above zero. */
  amountFils: bigint;
  foreign?: { currency: string; originalMinor: bigint; rate: string };
  reason: string;
  payRunId: string;
  kind: OtherPayRectKind;
  /** The file line that came back (kind rejected-line). */
  returnedLine?: number;
  /** Optional: must equal that line's recorded amount and the payment's. */
  returnedAmountFils?: bigint;
  /** The person preparing it (signs step 1). */
  preparedBy: string;
}

export interface OtherPayInput extends Omit<RectificationInput,
  "payRunId" | "kind"> {
  type: OtherPayType;
  rectification?: { payRunId: string; kind: OtherPayRectKind;
    returnedLine?: number; returnedAmountFils?: bigint };
}

const refuse = (message: string, field: string): ApiError =>
  new ApiError("VALIDATION_FAILED", message, { field });

/** The rectification's run and line, checked against the records. */
async function checkRectification(tx: Db, deps: HandlerDeps,
  companyId: string, i: OtherPayInput): Promise<void> {
  const r = i.rectification!;
  const [run] = await tx.query<{ status: string }>(
    `SELECT status FROM pay_runs WHERE company_id = $1 AND id = $2`,
    [companyId, r.payRunId]);
  if (run === undefined) throw new ApiError("NOT_FOUND");
  if (run.status !== "approved") {
    throw new ApiError("OTHER_PAY_RUN_NOT_APPROVED");
  }
  const person = await tx.query(
    `SELECT 1 FROM payslips WHERE company_id = $1 AND pay_run_id = $2
     AND employee_id = $3`, [companyId, r.payRunId, i.employeeId]);
  if (person.length === 0) {
    throw refuse("the person is not on that run", "employeeId");
  }
  if (r.kind !== "rejected-line") {
    // Only a returned line clears 2110; a pay error is expensed.
    if (r.returnedLine !== undefined || r.returnedAmountFils !== undefined) {
      throw refuse("a pay error names no file line", "returnedLine");
    }
    return;
  }
  const file = await tx.query(
    `SELECT 1 FROM sif_files WHERE company_id = $1 AND pay_run_id = $2`,
    [companyId, r.payRunId]);
  if (file.length === 0) throw new ApiError("OTHER_PAY_RUN_NOT_ISSUED");
  if (r.returnedLine === undefined) {
    throw refuse("name the file line that came back", "returnedLine");
  }
  const line = await returnedLineOf(tx, deps, companyId, r.payRunId,
    r.returnedLine);
  if (line === null) {
    throw refuse("that line is not recorded as returned", "returnedLine");
  }
  if (line.employeeId !== i.employeeId) {
    throw refuse("that line is not this person's", "employeeId");
  }
  // The line's own amount, from the recorded result: no free figure.
  if (i.amountFils !== line.fils ||
    (r.returnedAmountFils !== undefined &&
      r.returnedAmountFils !== line.fils)) {
    throw new ApiError("OTHER_PAY_LINE_AMOUNT");
  }
  const taken = await tx.query(
    `SELECT 1 FROM other_payments WHERE company_id = $1
     AND linked_pay_run_id = $2 AND returned_line = $3
     AND status NOT IN ('declined', 'void')`,
    [companyId, r.payRunId, r.returnedLine]);
  if (taken.length > 0) throw new ApiError("OTHER_PAY_LINE_TAKEN");
}

/**
 * The one insert behind the create route and `createRectification`.
 * Returns the new payment's id. Runs in the caller's transaction. The
 * chain is the company's current one, copied onto the draft, and the
 * preparer signs step 1.
 */
export async function insertOtherPayment(tx: Db, deps: HandlerDeps,
  companyId: string, i: OtherPayInput): Promise<string> {
  if (i.amountFils <= 0n || i.amountFils > MONEY_MAX_FILS) {
    throw refuse("the amount is outside the limit", "amount");
  }
  if ((i.type === "rectification") !== (i.rectification !== undefined)) {
    throw refuse("a rectification names its run, and only it",
      "rectification");
  }
  const person = await tx.query(
    "SELECT 1 FROM employees WHERE company_id = $1 AND id = $2",
    [companyId, i.employeeId]);
  if (person.length === 0) throw new ApiError("NOT_FOUND");
  if (i.rectification !== undefined) {
    await checkRectification(tx, deps, companyId, i);
  }
  const id = deps.newId();
  const at = deps.now().toISOString();
  const [v] = await tx.query<{ version: number; steps: unknown }>(
    `SELECT version, steps FROM other_payment_chain_versions
     WHERE company_id = $1 ORDER BY version DESC LIMIT 1`, [companyId]);
  const chain = v === undefined ? DEFAULT_OTHER_PAY_CHAIN : v.steps;
  const body: Body = { amount: i.amountFils.toString(),
    ...(i.foreign === undefined ? {} : {
      original: i.foreign.originalMinor.toString() }),
    ...(i.rectification?.kind === "rejected-line" ? { returned:
      (i.rectification.returnedAmountFils ?? i.amountFils).toString() }
      : {}) };
  const r = i.rectification;
  await tx.query(
    `INSERT INTO other_payments (id, company_id, type, employee_id,
       body_enc, currency, fx_rate, reason, linked_pay_run_id, rect_kind,
       returned_line, status, chain, chain_version, prepared_by,
       created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
       'draft', $12::jsonb, $13, $14, $15)`,
    [id, companyId, i.type, i.employeeId,
      await sealBody(tx, deps, companyId, id, body),
      i.foreign?.currency ?? "AED", i.foreign?.rate ?? null, i.reason,
      r?.payRunId ?? null, r?.kind ?? null, r?.returnedLine ?? null,
      JSON.stringify(chain), v?.version ?? 0, i.preparedBy, at]);
  await tx.query(
    `INSERT INTO other_payment_signoffs (company_id, other_payment_id,
       step, signed_by, signed_at) VALUES ($1, $2, 1, $3, $4)`,
    [companyId, id, i.preparedBy, at]);
  await appendAudit(tx, { companyId, at, actorUserId: i.preparedBy,
    action: "other-payment.created", entityType: "other-payment",
    entityId: id, data: { otherType: i.type, employeeId: i.employeeId,
      chainVersion: v?.version ?? 0, notAPayroll: true,
      ...(r === undefined ? {} : { rectKind: r.kind,
        linkedRunId: r.payRunId,
        ...(r.returnedLine === undefined ? {}
          : { returnedLine: r.returnedLine }) }),
      ...(i.foreign === undefined ? {}
        : { foreignCurrency: i.foreign.currency }) } });
  return id;
}

/**
 * For the pay-correction records: makes a rectification (a draft Other
 * payment of type rectification) and returns its id. Same transaction
 * pattern as every other write: the caller's `tx`, no commit here.
 */
export async function createRectification(tx: Db, deps: HandlerDeps,
  companyId: string, input: RectificationInput): Promise<string> {
  const { payRunId, kind, returnedLine, returnedAmountFils, ...rest } =
    input;
  return insertOtherPayment(tx, deps, companyId, { ...rest,
    type: "rectification",
    rectification: { payRunId, kind,
      ...(returnedLine === undefined ? {} : { returnedLine }),
      ...(returnedAmountFils === undefined ? {} : { returnedAmountFils }) },
  });
}

/** The wire body to the engine's fils: one conversion, once. */
export function amountOf(b: OtherPaymentCreate): { amountFils: bigint;
  foreign?: { currency: string; originalMinor: bigint; rate: string } } {
  if (b.foreign === undefined) return { amountFils: parseAed(b.amount!) };
  const originalMinor = parseAed(b.foreign.original);
  try {
    return { amountFils: convertToFils(originalMinor, b.foreign.rate),
      foreign: { currency: b.foreign.currency, originalMinor,
        rate: b.foreign.rate } };
  } catch (e) {
    if (e instanceof EngineError && e.code === "BAD_RATE") {
      throw new ApiError("OTHER_PAY_RATE_INVALID");
    }
    if (e instanceof EngineError) {
      throw refuse(e.message, "foreign");
    }
    throw e;
  }
}

export async function createOtherPayment(ctx: ReqCtx<OtherPaymentCreate>)
  : Promise<OtherPayment> {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  const a = amountOf(body);
  const r = body.rectification;
  const id = await insertOtherPayment(tx, deps, c, {
    type: body.type, employeeId: body.employeeId, amountFils: a.amountFils,
    ...(a.foreign === undefined ? {} : { foreign: a.foreign }),
    reason: body.reason, preparedBy: ctx.user!.id,
    ...(r === undefined ? {} : { rectification: { payRunId: r.payRunId,
      kind: r.kind,
      ...(r.returnedLine === undefined ? {}
        : { returnedLine: r.returnedLine }),
      ...(r.returnedAmount === undefined ? {} : {
        returnedAmountFils: parseAed(r.returnedAmount) }) } }) });
  const row = (await loadPayment(tx, c, id))!;
  return (await toWire(tx, deps, c, [row], mayReadPay(ctx.tenant!.role)))[0]!;
}
