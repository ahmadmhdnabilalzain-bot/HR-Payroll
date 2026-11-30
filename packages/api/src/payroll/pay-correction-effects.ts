import type { PayCorrectionEffect } from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { originationKindOf, queueOrigination } from
  "../ledger/staff-origination";
import { sealerFor } from "../people/employees";
import { dubaiDate } from "../time/dubai";
import { sealAmounts } from "./deduction-seal";
import { correctionPorts } from "./correction-ports";
import type { CorrectionRow, OpenLine, StoredEffect } from
  "./pay-correction-store";

/**
 * What a signed-off pay correction does (spec 7a). Lines of one person
 * are netted (owed to the person less owed back), the lines that
 * change the salary file apart from the rest:
 *  - net owed to the person: a rectification Other payment (through
 *    the port; the default records 'pending rectification');
 *  - net owed back: a deduction carried into the next month
 *    (`pay_deductions`, kind overpayment, taken by the next run);
 *  - file lines: nothing is paid here; the run's next file carries them.
 * The run, its snapshot and the payslips are never touched.
 */
const signed = (l: OpenLine): bigint =>
  l.direction === "owed-to-person" ? l.amountFils : -l.amountFils;

/** Net signed fils per person, ordered by employee id. */
export function netByEmployee(lines: readonly OpenLine[]):
  Map<string, bigint> {
  const out = new Map<string, bigint>();
  for (const l of lines) {
    out.set(l.employeeId, (out.get(l.employeeId) ?? 0n) + signed(l));
  }
  return new Map([...out].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}

/** The deduction reference of a correction: 14 characters, unique. */
export const deductionRef = (correctionId: string): string =>
  `PC${correctionId.replace(/-/g, "").slice(0, 12)}`;

const dir = (n: bigint): PayCorrectionEffect["direction"] =>
  n > 0n ? "owed-to-person" : "owed-back";

export async function applyEffects(tx: Db, deps: HandlerDeps, c: string,
  r: CorrectionRow, reason: string, lines: readonly OpenLine[],
  actor: string, at: string): Promise<StoredEffect[]> {
  const out: StoredEffect[] = [];
  const abs = (n: bigint) => (n < 0n ? -n : n).toString();
  const file = netByEmployee(lines.filter((l) => l.onFile));
  for (const [employeeId, n] of file) {
    if (n === 0n) continue;
    out.push({ kind: "salary-file", employeeId, direction: dir(n),
      amountFils: abs(n), status: "on-file", reference: null });
  }
  for (const [employeeId, n] of netByEmployee(
    lines.filter((l) => !l.onFile))) {
    if (n > 0n) {
      const res = await correctionPorts().rectify(tx, deps, c, {
        correctionId: r.id, payRunId: r.pay_run_id, employeeId,
        amountFils: n, reason, by: actor,
        preparedBy: r.prepared_by });
      out.push({ kind: "rectification", employeeId,
        direction: "owed-to-person", amountFils: abs(n),
        status: res.status === "created" ? "created" : "pending",
        reference: res.reference });
    } else if (n < 0n) {
      const id = deps.newId();
      const ref = deductionRef(r.id);
      // Sealed at rest like every deduction: no clear amount is stored.
      const sealed = sealAmounts(
        await sealerFor(tx, deps, c, "pay_deductions"), id, -n, null);
      await tx.query(
        `INSERT INTO pay_deductions (id, company_id, employee_id, kind,
           ref, amount_enc, instalment_enc, consent_on_file, status,
           created_by, created_at)
         VALUES ($1, $2, $3, 'overpayment', $4, $5, $6, false, 'open',
           $7, $8)`, [id, c, employeeId, ref, sealed.amount_enc,
          sealed.instalment_enc, actor, at]);
      await appendAudit(tx, { companyId: c, at, actorUserId: actor,
        action: "pay-deduction.created", entityType: "pay-deduction",
        entityId: id, data: { employeeId, kind: "overpayment",
          consentOnFile: false } });
      // What the run will take back is owed to the company: debit the
      // receivable once, as a loan or a charge does.
      const origin = originationKindOf("overpayment");
      if (origin !== null) {
        await queueOrigination(tx, deps, c, { kind: origin,
          sourceType: "pay-deduction", sourceId: id, amount: -n,
          date: dubaiDate(new Date(at)), by: actor }, at);
      }
      out.push({ kind: "deduction", employeeId, direction: "owed-back",
        amountFils: abs(n), status: "carried", reference: ref });
    }
  }
  return out;
}
