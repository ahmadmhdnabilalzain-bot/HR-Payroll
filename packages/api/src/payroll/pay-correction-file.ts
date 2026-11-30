import type { Payslip } from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { parseAed, toMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import { netByEmployee } from "./pay-correction-effects";
import { openLines } from "./pay-correction-store";
import { currentFile, isUsable, wasDownloaded } from "./sif-chain";
import { ApiError } from "../http/errors";

/**
 * Pay corrections that change the salary file (spec 7a, LEDGER 24ac
 * chain). A signed-off correction with `onFile` lines is laid over the
 * approved payslips when the run's next file is made; that file replaces
 * the current one, which stays on record. The payslips are not touched.
 */
export interface FileAdjustments {
  /** Net change per person, in fils (negative: less is paid). */
  byEmployee: Map<string, { fils: bigint; overtime: boolean }>;
  /** Signed-off corrections that change the file: the file's mark. */
  count: number;
}

export async function fileAdjustments(tx: Db, deps: HandlerDeps, c: string,
  runId: string): Promise<FileAdjustments> {
  const rows = await tx.query<{ id: string }>(
    `SELECT id FROM pay_corrections WHERE company_id = $1
     AND pay_run_id = $2 AND status = 'signed-off'
     AND changes_salary_file ORDER BY decided_at, id`, [c, runId]);
  const lines = [];
  for (const r of rows) {
    lines.push(...(await openLines(tx, deps, c, r.id))
      .filter((l) => l.onFile));
  }
  const byEmployee = new Map<string, { fils: bigint; overtime: boolean }>();
  for (const [id, n] of netByEmployee(lines)) {
    byEmployee.set(id, { fils: n, overtime: lines.some((l) =>
      l.employeeId === id && l.kind === "overtime") });
  }
  return { byEmployee, count: rows.length };
}

/**
 * The payslips as the file reads them: more pay is a one-off line in the
 * overtime bucket (when an overtime line caused it) or the other
 * allowances; less pay is a further deduction, taken in the usual order.
 */
export function applyFileAdjustments(payslips: Payslip[],
  adj: FileAdjustments): Payslip[] {
  if (adj.byEmployee.size === 0) return payslips;
  return payslips.map((p) => {
    const a = adj.byEmployee.get(p.employeeId);
    if (a === undefined || a.fils === 0n) return p;
    if (a.fils > 0n) {
      return { ...p, lines: [...p.lines, { code: "pay-correction",
        label: "Pay correction", amount: toMoney(fils(a.fils)),
        sifBucket: a.overtime ? "overtime" : "otherAllowances",
        kind: "one-off", traceId: "pay.correction" }] };
    }
    return { ...p, totalDeductions: toMoney(fils(
      parseAed(p.totalDeductions ?? "0.00") - a.fils)) };
  });
}

/**
 * The CORRECTION_FILE_ISSUED rule for pay: a file that is with the payer
 * (downloaded) cannot be changed by a correction; the money then moves as
 * a rectification or a deduction instead. A file not yet downloaded is
 * replaced by the next one.
 */
export async function refuseIfFileOut(tx: Db, deps: HandlerDeps, c: string,
  runId: string): Promise<void> {
  const file = await currentFile(tx, c, runId);
  if (file !== null && await isUsable(tx, deps, c, file) &&
    await wasDownloaded(tx, c, file.id)) {
    throw new ApiError("CORRECTION_FILE_ISSUED");
  }
}
