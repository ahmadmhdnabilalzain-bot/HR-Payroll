import { EngineError } from "@payroll/engine";
import { defaultLayout, generateSif, validateSif } from "@payroll/wps";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import type { RunSnapshot } from "../payroll/compute";
import type { RunRow } from "../payroll/pay-runs";
import { payslipsOfRun } from "../payroll/payslips";
import { buildSifBatch } from "../payroll/sif";
import { dubaiDate } from "../time/dubai";
import type { GateInput } from "./checks";

type DryRun = Pick<GateInput, "wpsSettingsMissing" | "bankMissing" |
  "sifFindings">;

const none: DryRun = { wpsSettingsMissing: false, bankMissing: [],
  sifFindings: [] };

/** Batch problems become the two gate inputs; others are rethrown. */
function batchProblem(e: unknown): DryRun {
  if (!(e instanceof ApiError)) throw e;
  if (e.code === "COMPANY_WPS_SETTINGS_MISSING") {
    return { ...none, wpsSettingsMissing: true, sifFindings: null };
  }
  if (e.code === "EMPLOYEE_BANK_MISSING") {
    const ids = (e.detail?.employeeIds ?? []) as string[];
    return { ...none, bankMissing: ids, sifFindings: null };
  }
  throw e;
}

/**
 * The SIF the run would produce, generated and validated in memory
 * (format dry run; nothing is stored). A generation refusal is one
 * error finding with the engine's code.
 */
export async function sifDryRun(tx: Db, deps: HandlerDeps, c: string,
  run: RunRow, s: RunSnapshot): Promise<DryRun> {
  const [co] = await tx.query<{ wps_employer_id: string | null;
    wps_bank_routing: string | null }>(
    "SELECT wps_employer_id, wps_bank_routing FROM companies WHERE id = $1",
    [c]);
  const at = deps.now();
  let batch;
  try {
    batch = buildSifBatch({ employerId: co?.wps_employer_id ?? null,
      bankRoutingCode: co?.wps_bank_routing ?? null, period: s.period,
      payslips: await payslipsOfRun(tx, deps, c, run.id),
      snapshot: new Map(s.employees.map((e) => [e.employeeId, e])), at });
  } catch (e) {
    return batchProblem(e);
  }
  try {
    const text = generateSif(batch).text;
    return { ...none, sifFindings: validateSif(text, defaultLayout,
      dubaiDate(at)).map((f) => ({ code: f.code, severity: f.severity })) };
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    return { ...none, sifFindings: [{ code: e.code, severity: "error" }] };
  }
}
