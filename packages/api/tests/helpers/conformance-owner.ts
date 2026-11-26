import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> })
  => Promise<Res>;

/**
 * Plan 11 Task 2 in the conformance flow, before the run is approved:
 * a contract figure that differs from the salary gives one review
 * finding, and every review finding is acknowledged.
 */
export async function gateFlow(hit: Hitter, owner: string, c: string,
  runId: string, employeeId: string): Promise<void> {
  await hit("getPayRunGate", owner, c, { id: runId });
  await hit("createContractSalary", owner, c, { id: employeeId },
    { basic: "1.00", total: "1.00", effectiveFrom: "2026-01-01",
      source: "other" });
  await hit("listContractSalaries", owner, c, { id: employeeId });
  const g = await hit("getPayRunGate", owner, c, { id: runId });
  for (const f of g.body.findings) {
    if (f.severity !== "review" || f.acknowledged !== null) continue;
    await hit("acknowledgeGateFinding", owner, c, { id: runId },
      { fingerprint: f.fingerprint, note: "conformance" });
  }
  await hit("replayPayRun", owner, c, { id: runId },
    { change: { kind: "raise", bps: 500 } });
}

/** Task 6, after the run is approved: PDF, verification and keys. */
export async function verifyFlow(hit: Hitter, owner: string, emp: string,
  c: string): Promise<void> {
  const mine = await hit("listMyPayslips", emp, c);
  const slip = mine.body.items[0];
  await hit("downloadPayslipPdf", emp, c, { id: slip.id });
  const token = String(slip.verificationUrl).split("#")[1];
  await hit("verifyPayslip", null, null, {}, { token });
  await hit("verifyPayslip", null, null, {}, { token: "v1.nope" });
  await hit("listVerificationKeys", owner, c);
  const old = token!.split(".")[1]!;
  await hit("rotateVerificationKey", owner, c);
  await hit("revokeVerificationKey", owner, c, { kid: old });
  await hit("revokeVerificationKey", owner, c, { kid: old });
}

/** Task 7, after the run is approved: one correction, then cancel. */
export async function correctionFlow(hit: Hitter, owner: string,
  c: string, runId: string, employeeId: string): Promise<void> {
  const body = { category: "data-entry", reason: "Conformance correction",
    entries: [{ employeeId, componentOverrides: [
      { code: "basic", amount: "4100.00" },
      { code: "housing", amount: "1500.00" }] }] };
  const r = await hit("createCorrection", owner, c, { id: runId }, body,
    { headers: { "idempotency-key": "conf-correction" } });
  const id = r.body.id as string;
  await hit("listCorrections", owner, c, {}, undefined,
    { query: `?payRunId=${runId}` });
  await hit("getCorrection", owner, c, { id });
  await hit("downloadCorrectionDelta", owner, c, { id });
  await hit("cancelCorrection", owner, c, { id });
  await hit("cancelCorrection", owner, c, { id });
}

/** Task 8: datasets, a run, a definition, exports and a schedule. */
export async function reportFlow(hit: Hitter, owner: string, c: string)
  : Promise<void> {
  const spec = { dataset: "payroll-register", columns: ["employeeNumber",
    "gross"], filters: { periodMode: "fixed", fromPeriod: { year: 2026,
    month: 3 }, toPeriod: { year: 2026, month: 3 } } };
  await hit("listReportDatasets", owner, c);
  await hit("runReport", owner, c, {}, spec);
  await hit("runReport", owner, c, {}, { ...spec, columns: ["nope"] });
  const d = await hit("createReportDefinition", owner, c, {},
    { name: "Register", spec });
  const id = d.body.id as string;
  await hit("updateReportDefinition", owner, c, { id }, { name: "Reg" });
  await hit("listReportDefinitions", owner, c);
  const e = await hit("exportReport", owner, c, { id }, { format: "csv" });
  await hit("listReportExports", owner, c);
  await hit("downloadReportExport", owner, c, { id: e.body.id });
  const s = await hit("createReportSchedule", owner, c, {},
    { definitionId: id, cadence: { kind: "weekly", weekday: 1 },
      format: "pdf" });
  await hit("updateReportSchedule", owner, c, { id: s.body.id },
    { active: false });
  await hit("listReportSchedules", owner, c);
}

/** Task 9: evidence, readiness and one inspection pack. */
export async function evidenceFlow(hit: Hitter, owner: string, c: string,
  fileId: string): Promise<void> {
  const e = await hit("addEvidence", owner, c, {}, { fileId,
    category: "trade-licence", label: "Trade licence" });
  await hit("listEvidence", owner, c, {}, undefined,
    { query: "?category=trade-licence" });
  await hit("downloadEvidence", owner, c, { id: e.body.id });
  await hit("getAuditReadiness", owner, c);
  await hit("confirmReadinessItem", owner, c,
    { itemId: "trade-licence-on-file" }, { evidenceIds: [e.body.id] });
  await hit("confirmReadinessItem", owner, c,
    { itemId: "wps-employer-set" }, { evidenceIds: [e.body.id] });
  const p = await hit("generateInspectionPack", owner, c, {},
    { from: "2026-03-01", to: "2026-03-31", parts: ["audit", "payslips"] });
  await hit("listInspectionPacks", owner, c);
  await hit("downloadInspectionPack", owner, c, { id: p.body.id });
  await hit("getOwnerBrief", owner, c);
}

/** Task 5, after the run is approved: calendar, filings and score. */
export async function deadlineFlow(hit: Hitter, owner: string, c: string)
  : Promise<void> {
  const q = { query: "?from=2026-01-01&to=2026-12-31" };
  await hit("listDeadlines", owner, c, {}, undefined, q);
  await hit("downloadDeadlinesIcs", owner, c, {}, undefined, q);
  await hit("putFiling", owner, c, { kind: "wps-salary", year: "2026",
    month: "6" }, { doneOn: "2026-07-01" });
  await hit("putFiling", owner, c, { kind: "wps-salary", year: "2026",
    month: "7" }, { doneOn: "2026-08-01", amountDue: "1.00" });
  await hit("listFilings", owner, c, {}, undefined,
    { query: "?year=2026" });
  await hit("getComplianceScore", owner, c);
}
