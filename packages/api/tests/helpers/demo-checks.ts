import { parseAed } from "@payroll/engine";
import { fieldAt, parseSif } from "@payroll/wps";
import { expect } from "vitest";
import { money } from "../../src/demo/seed/money";
import type { DemoWorld } from "./demo-world";

const sumOf = (xs: { amount: string }[]) =>
  xs.reduce((n, x) => n + parseAed(x.amount), 0n);

/** The October run: payslips sum, SIF sums, engine numbers entered. */
export async function checkPayroll(w: DemoWorld): Promise<{
  apiGross: bigint; sifTotal: bigint }> {
  const t = await w.as("owner");
  const runs = await w.get(t, "/v1/pay-runs");
  const oct = runs.body.items.find((r: { period: { month: number } }) =>
    r.period.month === 10);
  const nov = runs.body.items.find((r: { period: { month: number } }) =>
    r.period.month === 11);
  expect(oct.status).toBe("approved");
  expect(nov.status).toBe("draft");
  const slips = (await w.get(t, `/v1/pay-runs/${oct.id}/payslips`)).body
    .items as { lines: { amount: string }[]; gross: string; net: string;
      salaryNet: string; reimbursementTotal: string }[];
  expect(slips).toHaveLength(w.demo.payRun.payslips.length);
  for (const s of slips) {
    expect(money(sumOf(s.lines))).toBe(s.gross);
    expect(s.salaryNet).toBe(s.gross);
  }
  const nets = slips.reduce((n, s) => n + parseAed(s.salaryNet), 0n);
  expect(money(nets)).toBe(oct.gross);
  // The API enters the engine's earnings: gross matches the engine.
  expect(oct.gross).toBe(money(w.demo.payRun.totals.gross));
  const sif = await w.get(t, `/v1/sif-files/${oct.sifFileId}/download`);
  const edrs = parseSif(sif.text).records.filter((r) => r.type === "EDR");
  const sifTotal = edrs.reduce((n, r) => n + parseAed(fieldAt(r, 8)) +
    parseAed(fieldAt(r, 9)), 0n);
  expect(money(sifTotal)).toBe(oct.gross);
  return { apiGross: parseAed(oct.gross), sifTotal };
}

/** The audit chain of the demo company verifies. */
export async function checkAudit(w: DemoWorld): Promise<void> {
  const t = await w.as("owner");
  const r = await w.get(t, "/v1/audit-events/verify");
  expect(r.status, r.text).toBe(200);
  expect(r.body.ok, r.text).toBe(true);
}
