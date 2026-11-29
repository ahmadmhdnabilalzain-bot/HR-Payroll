import {
  SIF_STATEMENT,
  SIF_STATEMENT_UNCONFIRMED,
  toWireSifFile,
} from "../contract";
import { param, signedIn, type Ctx, type Handler } from "./context";
import { dubaiClock, dubaiDate } from "./dates";
import { MockFail, notFound } from "./fail";
import { findRun } from "./handlers-payroll";
import type { MockSif } from "./seed-types";
import { buildSif } from "./sif";
import { newId, record, replace } from "./state";

/**
 * As the api: the file calls answer for every route but `excluded`
 * (404 there, no reason). The neutral salary file calls have no client
 * method yet, so the mock offers none.
 */
function onlyComputed(c: Ctx): void {
  if (c.s.company.wpsRoute === "excluded") throw notFound("salary file");
}

/** The record's statement follows the route now, as in the api. */
function wire(c: Ctx, file: MockSif["file"]) {
  return toWireSifFile({ ...file, statement:
    c.s.company.wpsRoute === "unconfirmed" ? SIF_STATEMENT_UNCONFIRMED
      : SIF_STATEMENT });
}

/** A second call for the same run returns the stored file (Plan 3). */
function createSif(c: Ctx, runId: string): MockSif {
  onlyComputed(c);
  const run = findRun(c, runId);
  if (run.status !== "approved") {
    throw new MockFail("RUN_NOT_APPROVED", "sign off the run first");
  }
  const stored = c.s.sifs.find((x) => x.file.payRunId === run.id);
  if (stored !== undefined) return stored;
  const sif = buildSif({ id: newId(c.s, "sif"), payRunId: run.id,
    company: c.s.company,
    slips: c.s.payslips.filter((p) => p.payRunId === run.id),
    employees: c.s.employees, createdDate: dubaiDate(c.now),
    createdTime: dubaiClock(c.now), createdAt: c.now, today: c.today });
  c.s.sifs = [...c.s.sifs, sif];
  c.s.runs = replace(c.s.runs, { ...run, sifFileId: sif.file.id });
  const { fileName, errorCount, warningCount } = sif.file;
  record(c.s, signedIn(c), { at: c.now, action: "sif.generated",
    entityType: "sif-file", entityId: sif.file.id,
    data: { fileName, errorCount, warningCount } });
  return sif;
}

function findSif(c: Ctx, id: string): MockSif {
  onlyComputed(c);
  const sif = c.s.sifs.find((x) => x.file.id === id);
  if (sif === undefined) throw notFound("salary file");
  return sif;
}

function download(c: Ctx, id: string): string {
  const sif = findSif(c, id);
  record(c.s, signedIn(c), { at: c.now, action: "sif.downloaded",
    entityType: "sif-file", entityId: id,
    data: { fileName: sif.file.fileName } });
  return sif.text;
}

export const SIF_HANDLERS = {
  createSif: (c, r) => wire(c, createSif(c, param(r)).file),
  getSifFile: (c, r) => wire(c, findSif(c, param(r)).file),
  downloadSif: (c, r) => download(c, param(r)),
} satisfies Record<string, Handler>;
