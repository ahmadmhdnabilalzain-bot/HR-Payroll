import {
  NOT_A_PAYROLL,
  type ChainStep,
  type OtherPayChain,
  type OtherPayment,
  type OtherPayRectKind,
  type OtherPayType,
  type PayRunApprovalChain,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import { sealerFor } from "../people/employees";

/**
 * Reads and writes of the Other payment tables (LEDGER 24ba): the
 * payment, its sealed body, its chain and its signatures. NOT A
 * PAYROLL: nothing here touches pay_runs, runTotals or a pay file.
 */
export interface OtherRow {
  id: string;
  company_id: string;
  type: OtherPayType;
  employee_id: string;
  body_enc: string;
  currency: string;
  fx_rate: string | null;
  reason: string;
  linked_pay_run_id: string | null;
  rect_kind: OtherPayRectKind | null;
  returned_line: number | null;
  status: OtherPayment["status"];
  chain: ChainStep[];
  chain_version: number;
  prepared_by: string;
  created_at: string;
  signed_off_by: string | null;
  signed_off_at: string | null;
  declined_by: string | null;
  declined_at: string | null;
  declined_reason: string | null;
  voided_by: string | null;
  voided_at: string | null;
  paid_reference: string | null;
  paid_by: string | null;
  paid_at: string | null;
  statement_reference: string | null;
  statement_date: string | null;
  matched_by: string | null;
  matched_at: string | null;
}

/** The sealed body: every figure as a decimal string of whole units. */
export interface Body {
  /** Fils in the company currency. */
  amount: string;
  /** Foreign only: the original amount in minor units (hundredths). */
  original?: string;
  /** A returned line's own amount, in fils. */
  returned?: string;
}

export const SELECT = `SELECT p.*, y.reference AS paid_reference,
    y.paid_by, y.paid_at, m.statement_reference,
    m.statement_date::text AS statement_date, m.matched_by, m.matched_at
  FROM other_payments p
  LEFT JOIN other_payment_payments y ON y.company_id = p.company_id
    AND y.other_payment_id = p.id
  LEFT JOIN other_payment_statement_matches m ON m.company_id = p.company_id
    AND m.other_payment_id = p.id`;

export async function sealBody(tx: Db, deps: HandlerDeps, companyId: string,
  id: string, b: Body): Promise<string> {
  const s = await sealerFor(tx, deps, companyId, "other_payments");
  return s.seal("body_enc", id, JSON.stringify(b))!;
}

export async function openBody(tx: Db, deps: HandlerDeps, companyId: string,
  r: Pick<OtherRow, "id" | "body_enc">): Promise<Body> {
  const s = await sealerFor(tx, deps, companyId, "other_payments");
  return JSON.parse(s.open("body_enc", r.id, r.body_enc)!) as Body;
}

export async function loadPayment(tx: Db, companyId: string, id: string,
  lock = false): Promise<OtherRow | null> {
  const [r] = await tx.query<OtherRow>(`${SELECT}
    WHERE p.company_id = $1 AND p.id = $2${lock ? " FOR UPDATE OF p" : ""}`,
  [companyId, id]);
  return r ?? null;
}

interface SignRow { other_payment_id: string; step: number;
  signed_by: string; signed_at: string }

/** Each payment's chain and who has signed which step. */
async function chainsOf(tx: Db, rows: OtherRow[])
  : Promise<Map<string, PayRunApprovalChain>> {
  const ids = rows.map((r) => r.id);
  const signed = ids.length === 0 ? [] : await tx.query<SignRow>(
    `SELECT other_payment_id, step, signed_by, signed_at
     FROM other_payment_signoffs WHERE other_payment_id = ANY($1::uuid[])
     ORDER BY other_payment_id, step`, [ids]);
  return new Map(rows.map((r) => {
    const mine = signed.filter((s) => s.other_payment_id === r.id);
    const steps = r.chain.map((s, i) => {
      const hit = mine.find((m) => m.step === i + 1);
      return { position: i + 1, who: s.who, mfaStepUp: s.mfaStepUp,
        signedBy: hit?.signed_by ?? null, signedAt: hit?.signed_at ?? null };
    });
    const next = steps.find((s) => s.signedBy === null)?.position ?? null;
    return [r.id, { version: r.chain_version, steps, next }];
  }));
}

/** Only owner and HR see pay; any other reader gets null amounts. */
export const mayReadPay = (role: string): boolean =>
  role === "owner" || role === "hr";

const money = (fils_: string, mask: boolean): string | null =>
  mask ? null : toMoney(fils(BigInt(fils_)));

/**
 * The wire payments. `pay: false` masks every amount (the sealed body
 * is not even opened), like a payslip for a reader without pay.
 */
export async function toWire(tx: Db, deps: HandlerDeps, companyId: string,
  rows: OtherRow[], pay: boolean): Promise<OtherPayment[]> {
  const chains = await chainsOf(tx, rows);
  const out: OtherPayment[] = [];
  for (const r of rows) {
    const b = pay ? await openBody(tx, deps, companyId, r) : null;
    const m = (v: string | undefined) => b === null || v === undefined
      ? null : money(v, false);
    out.push({
      id: r.id, notAPayroll: true, label: NOT_A_PAYROLL, type: r.type,
      employeeId: r.employee_id, amount: m(b?.amount),
      currency: "AED",
      foreign: r.fx_rate === null ? null : { currency: r.currency,
        original: m(b?.original), rate: r.fx_rate },
      reason: r.reason,
      rectification: r.linked_pay_run_id === null || r.rect_kind === null
        ? null : { payRunId: r.linked_pay_run_id, kind: r.rect_kind,
          returnedLine: r.returned_line, returnedAmount: m(b?.returned) },
      status: r.status, preparedBy: r.prepared_by, createdAt: r.created_at,
      signedOffBy: r.signed_off_by, signedOffAt: r.signed_off_at,
      declined: r.declined_by === null ? null : { by: r.declined_by,
        at: r.declined_at!, reason: r.declined_reason! },
      voided: r.voided_by === null ? null : { by: r.voided_by,
        at: r.voided_at! },
      payment: r.paid_by === null ? null : { reference: r.paid_reference!,
        paidBy: r.paid_by, paidAt: r.paid_at! },
      statementMatch: r.matched_by === null ? null
        : { statementReference: r.statement_reference!,
          statementDate: r.statement_date!, matchedBy: r.matched_by,
          matchedAt: r.matched_at! },
      approvalChain: chains.get(r.id)! });
  }
  return out;
}

/** The suggested chain: HR prepares, the owner signs last with a code. */
export const DEFAULT_OTHER_PAY_CHAIN: readonly ChainStep[] = [
  { who: "hr", mfaStepUp: false },
  { who: "owner", mfaStepUp: true },
];

interface VersionRow { version: number; steps: ChainStep[];
  set_by: string; set_at: string }

const LATEST = `SELECT version, steps, set_by, set_at
  FROM other_payment_chain_versions WHERE company_id = $1
  ORDER BY version DESC LIMIT 1`;

export async function chainView(tx: Db, companyId: string)
  : Promise<OtherPayChain> {
  const [r] = await tx.query<VersionRow>(LATEST, [companyId]);
  return r === undefined ? { configured: false, version: 0,
    steps: [...DEFAULT_OTHER_PAY_CHAIN], setBy: null, setAt: null }
    : { configured: true, version: r.version, steps: r.steps,
      setBy: r.set_by, setAt: r.set_at };
}
