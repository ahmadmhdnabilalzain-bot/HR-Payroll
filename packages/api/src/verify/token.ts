import type { Payslip } from "@payroll/contract";

/**
 * Pure: the payslip verification code format (Plan 11 Task 6 design).
 * `v1.<kid>.<companyId>.<payslipId>.<base64url Ed25519 signature>`.
 * The signed message names the company, the payslip, the hash of its
 * sealed body and the issue time, so a code cannot be moved to
 * another payslip or company.
 */
export interface ParsedToken {
  kid: string;
  companyId: string;
  payslipId: string;
  sig: Uint8Array;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-" +
  "[0-9a-f]{12}";
const TOKEN = new RegExp(`^v1\\.([0-9a-f]{16})\\.(${UUID})\\.(${UUID})` +
  "\\.([A-Za-z0-9_-]{86})$");

export function parseToken(t: string): ParsedToken | null {
  const m = TOKEN.exec(t);
  if (m === null) return null;
  const sig = new Uint8Array(Buffer.from(m[4]!, "base64url"));
  if (sig.length !== 64) return null;
  return { kid: m[1]!, companyId: m[2]!, payslipId: m[3]!, sig };
}

export function formatToken(kid: string, companyId: string,
  payslipId: string, sig: Uint8Array): string {
  return `v1.${kid}.${companyId}.${payslipId}.` +
    Buffer.from(sig).toString("base64url");
}

export function sealMessage(companyId: string, payslipId: string,
  bodyHash: string, issuedAt: string): Uint8Array {
  return new TextEncoder().encode(["payslip-verification:v1", companyId,
    payslipId, bodyHash, issuedAt].join("\n"));
}

/** The fields a seal covers: what was paid, nothing derived later. */
export function sealBody(p: Payslip): unknown {
  return { id: p.id, payRunId: p.payRunId, employeeId: p.employeeId,
    period: p.period, lines: p.lines.map((l) => ({ code: l.code,
      amount: l.amount })), gross: p.gross, net: p.net };
}
