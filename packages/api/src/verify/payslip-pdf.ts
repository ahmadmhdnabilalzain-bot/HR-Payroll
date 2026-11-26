import { VERIFY_STATEMENT, type Payslip } from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { renderTablePdf, type TableDoc } from "../export/pdf-table";
import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { payslipFor } from "../payroll/payslips";
import { ensureSeal, loadSlip } from "./seal";

const ym = (p: Payslip["period"]) =>
  `${p.year}-${String(p.month).padStart(2, "0")}`;

function settlementNotes(p: Payslip): string[] {
  const s = p.settlement;
  if (s === null) return [];
  if (s.status === "refused") {
    return [`Final settlement not computed: ${s.message}`];
  }
  return [`Final settlement (shown, not in the salary file): gratuity ` +
    `${s.gratuity}, leave pay ${s.leavePay}, total ${s.total} AED.`,
  ...s.notComputed.map((n) => `Settlement not computed: ${n}`)];
}

/** The payslip as a table document, every number from the payslip. */
export function payslipDoc(p: Payslip, companyName: string,
  employeeNumber: string, verifyUrl: string, token: string): TableDoc {
  const rows = [...p.lines.map((l) => [l.label, l.amount]),
    ["Gross", p.gross],
    ...p.reimbursements.map((r) => [`Reimbursement: ${r.label}`, r.amount]),
    ["Net", p.net]];
  return { title: `Payslip ${ym(p.period)}`,
    meta: [["Company", companyName], ["Employee", p.employeeName],
      ["Employee number", employeeNumber], ["Period", ym(p.period)]],
    columns: [{ label: "Item", align: "left", width: 3 },
      { label: "Amount (AED)", align: "right", width: 1 }],
    rows,
    notes: [...p.notComputed.map((n) => `Not computed: ${n}`),
      ...settlementNotes(p),
      ...(p.reimbursementNote === null ? [] : [p.reimbursementNote]),
      VERIFY_STATEMENT],
    qr: { text: `${verifyUrl}#${token}`,
      caption: `Check this payslip: ${verifyUrl}` } };
}

/** Rendered PDF bytes of a sealed payslip (also for the pack). */
export async function payslipPdfBytes(tx: Db, deps: HandlerDeps,
  c: string, p: Payslip): Promise<{ bytes: Uint8Array; number: string }> {
  const token = await ensureSeal(tx, deps, c, p);
  const [e] = await tx.query<{ number: string }>(
    "SELECT number FROM employees WHERE company_id = $1 AND id = $2",
    [c, p.employeeId]);
  const [co] = await tx.query<{ name: string }>(
    "SELECT name FROM companies WHERE id = $1", [c]);
  const number = e?.number ?? "unknown";
  const bytes = await renderTablePdf(payslipDoc(p, co?.name ?? "", number,
    deps.verifyBaseUrl, token), deps.now());
  return { bytes, number };
}

/** GET /v1/payslips/{id}/pdf: Plan 3's payslip scope; approved only. */
export async function payslipPdf(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<BinaryReply> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const p = await payslipFor(tx, deps, ctx.tenant!, ctx.params.id);
  const slip = await loadSlip(tx, deps, c, p.id);
  if (slip?.runStatus !== "approved") {
    throw new ApiError("PAYSLIP_NOT_APPROVED");
  }
  const out = await payslipPdfBytes(tx, deps, c, slip.payslip);
  await ownerAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "payslip.downloaded",
    entityType: "payslip", entityId: p.id, data: { payslipId: p.id } });
  const safe = out.number.replace(/[^A-Za-z0-9-]/g, "_");
  return new BinaryReply(out.bytes, "application/pdf",
    `payslip-${ym(p.period)}-${safe}.pdf`);
}
