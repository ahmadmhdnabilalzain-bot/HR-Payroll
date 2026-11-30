import { fieldAt, parseSif } from "@payroll/wps";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { sealerFor } from "../people/employees";
import { loadRun } from "../payroll/pay-runs";
import { openSnapshot } from "../payroll/snapshot";

/**
 * What the run's recorded file result says about one line that came
 * back: its own amount in fils and whose it is. Null when the results
 * are not recorded or the line was paid (or is not in the file). The
 * rectification for a returned line is checked against this, never
 * against a figure the person types.
 */
export interface ReturnedLine { fils: bigint; employeeId: string | null }

const strip = (id: string): string => id.replace(/^0+/, "");

export async function returnedLineOf(tx: Db, deps: HandlerDeps, c: string,
  runId: string, line: number): Promise<ReturnedLine | null> {
  const [res] = await tx.query<{ file_id: string;
    details_enc: string | null }>(
    `SELECT file_id, details_enc FROM file_life_steps
     WHERE company_id = $1 AND pay_run_id = $2 AND step = 'results'`,
    [c, runId]);
  if (res === undefined || res.details_enc === null) return null;
  const life = await sealerFor(tx, deps, c, "file_life_steps");
  const lines = JSON.parse(life.open("details_enc", runId,
    res.details_enc)!) as { line: number; fils: string; state: string }[];
  const hit = lines.find((l) => l.line === line && l.state === "returned");
  if (hit === undefined) return null;
  const [f] = await tx.query<{ id: string; text_enc: string }>(
    `SELECT id, text_enc FROM sif_files WHERE company_id = $1 AND id = $2`,
    [c, res.file_id]);
  let employeeId: string | null = null;
  if (f !== undefined) {
    const files = await sealerFor(tx, deps, c, "sif_files");
    const edr = parseSif(files.open("text_enc", f.id, f.text_enc)!)
      .records.filter((r) => r.type === "EDR")[line - 1];
    const run = await loadRun(tx, c, runId);
    const snap = await openSnapshot(tx, deps, c, runId, run.snapshot_enc);
    const person = edr === undefined ? "" : strip(fieldAt(edr, 2));
    employeeId = person === "" ? null : snap.employees.find((e) =>
      e.labourPersonId !== null && strip(e.labourPersonId) === person)
      ?.employeeId ?? null;
  }
  return { fils: BigInt(hit.fils), employeeId };
}
