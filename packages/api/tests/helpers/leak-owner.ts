import type { App } from "../../src/http/context";
import type { Seeded } from "./seed";
import { call, fakePdf, upload } from "./test-app";

/**
 * Plan 11's GET routes in the leak test: `{id}` kinds (existing kinds
 * where the id is a pay run or an employee) and query strings. Every
 * Plan 11 GET route is owner and hr only (mayView), except the payslip
 * PDF, which follows Plan 3's payslip scope.
 */
export const OWNER_ID_KIND: Record<string, string | null> = {
  getPayRunGate: "payRun",
  listContractSalaries: "employee",
  listDeadlines: null,
  downloadDeadlinesIcs: null,
  listFilings: null,
  getComplianceScore: null,
  downloadPayslipPdf: "payslip",
  listVerificationKeys: null,
  listCorrections: null,
  getCorrection: "correction",
  downloadCorrectionDelta: "correction",
  listReportDatasets: null,
  listReportDefinitions: null,
  listReportExports: null,
  downloadReportExport: "export",
  listReportSchedules: null,
  listEvidence: null,
  downloadEvidence: "evidence",
  getAuditReadiness: null,
  listInspectionPacks: null,
  downloadInspectionPack: "pack",
  getOwnerBrief: null,
};

/** Kinds whose ids come from `ownerFixtures` (owner and hr only). */
export const OWNER_KINDS = ["correction", "export", "evidence", "pack"];

/**
 * Plan 11 records for the leak test's company, after its run is
 * approved: a pending correction of the outsider's pay.
 */
export async function ownerFixtures(ctx: { app: App }, s: Seeded,
  runId: string): Promise<Record<string, string>> {
  const r = await call(ctx.app, s.hr.token, s.companyId, "POST",
    `/v1/pay-runs/${runId}/corrections`, { category: "data-entry",
      reason: "Leak test correction", entries: [{
        employeeId: s.emp.outsider, componentOverrides: [
          { code: "basic", amount: "6000.00" },
          { code: "housing", amount: "1500.00" }] }] },
    { "idempotency-key": "leak-correction" });
  if (r.status !== 201) throw new Error(`correction ${r.status} ${r.text}`);
  const as = (path: string, body: unknown) => call(ctx.app, s.hr.token,
    s.companyId, "POST", path, body);
  const d = await as("/v1/report-definitions", { name: "Register",
    spec: { dataset: "payroll-register", columns: ["employeeName", "gross"],
      filters: { periodMode: "fixed", fromPeriod: { year: 2026, month: 3 },
        toPeriod: { year: 2026, month: 3 } } } });
  const e = await as(`/v1/report-definitions/${d.body.id}/exports`,
    { format: "csv" });
  if (e.status !== 201) throw new Error(`export ${e.status} ${e.text}`);
  const f = await upload(ctx.app, s.hr.token, s.companyId, "lic.pdf",
    fakePdf("leak-licence"));
  const ev = await as("/v1/evidence", { fileId: f.id,
    category: "trade-licence", label: "Licence" });
  const p = await call(ctx.app, s.owner.token, s.companyId, "POST",
    "/v1/inspection-packs", { from: "2026-03-01", to: "2026-03-31",
      parts: ["audit"] });
  if (p.status !== 201) throw new Error(`pack ${p.status} ${p.text}`);
  return { correction: r.body.id, export: e.body.id, evidence: ev.body.id,
    pack: p.body.id };
}

export const OWNER_QUERY: Record<string, string> = {
  listDeadlines: "?from=2026-01-01&to=2026-12-31",
  downloadDeadlinesIcs: "?from=2026-01-01&to=2026-12-31",
  listFilings: "?year=2026",
};
