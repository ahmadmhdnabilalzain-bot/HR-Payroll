import { OWNER_ROUTES, ROUTES, type RouteDef } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { ownerFixtures } from "./helpers/leak-owner";
import { seedCompany, type Seeded } from "./helpers/seed";
import { ackAndApprove, seedTwoMonths } from "./helpers/seed-owner";
import {
  call,
  callBytes,
  fakePdf,
  makeApp,
  upload,
} from "./helpers/test-app";

/**
 * Review Focus 1: every file route of Plan 11 (PDF, ZIP, CSV, ICS and
 * stored downloads), called by a manager and an employee with another
 * employee's or an owner-only record: 403 or 404, never file bytes.
 */
const FILE_TYPES = ["application/pdf", "application/zip", "text/csv",
  "text/calendar"];
const ownerIds = new Set(OWNER_ROUTES.map((r) => r.id));
const routes = ROUTES.filter((r) => r.method === "GET" &&
  (FILE_TYPES.includes(r.contentType ?? "") ||
    (r.contentType === "binary" && ownerIds.has(r.id))));

describe("binary_routes_deny_other_roles", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-30T08:00:00.000Z" });
    s = await seedCompany(ctx, "bin");
    const { marRunId } = await seedTwoMonths(ctx, s);
    await ackAndApprove(ctx.app, s.owner, s.companyId, marRunId);
    Object.assign(ids, await ownerFixtures(ctx, s, marRunId));
    const slips = await call(ctx.app, s.hr.token, s.companyId, "GET",
      `/v1/pay-runs/${marRunId}/payslips`);
    ids.payslip = slips.body.items.find((p: any) =>
      p.employeeId === s.emp.outsider).id;
    const f = await upload(ctx.app, s.hr.token, s.companyId, "l.pdf",
      fakePdf("licence"));
    ids.evidence = (await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/evidence", { fileId: f.id, category: "trade-licence",
        label: "Licence" })).body.id;
    ids.pack = (await call(ctx.app, s.owner.token, s.companyId, "POST",
      "/v1/inspection-packs", { from: "2026-03-01", to: "2026-03-31",
        parts: ["payslips", "audit"] })).body.id;
  });

  const ID_OF: Record<string, string> = {
    downloadPayslipPdf: "payslip", downloadCorrectionDelta: "correction",
    downloadReportExport: "export", downloadEvidence: "evidence",
    downloadInspectionPack: "pack" };
  const QUERY: Record<string, string> = {
    downloadDeadlinesIcs: "?from=2026-01-01&to=2026-12-31" };
  const pathOf = (r: RouteDef) => r.path.replace("{id}",
    ids[ID_OF[r.id] ?? ""] ?? "00000000-0000-4000-8000-000000000000") +
    (QUERY[r.id] ?? "");

  it("covers every Plan 11 file route", () => {
    expect(routes.map((r) => r.id).sort()).toEqual(["downloadCorrectionDelta",
      "downloadDeadlinesIcs", "downloadEvidence", "downloadInspectionPack",
      "downloadPayslipPdf", "downloadReportExport"].sort());
  });

  it("owners do get the files (the test is not vacuous)", async () => {
    for (const r of routes) {
      const res = await callBytes(ctx.app, s.owner.token, s.companyId,
        pathOf(r));
      expect(res.status, r.id).toBe(200);
    }
  });

  it("managers and employees get 403 or 404 and no file bytes",
    async () => {
      for (const r of routes) {
        for (const u of [s.manager, s.employee]) {
          const res = await callBytes(ctx.app, u.token, s.companyId,
            pathOf(r));
          const head = Buffer.from(res.bytes.subarray(0, 5)).toString(
            "latin1");
          const text = new TextDecoder().decode(res.bytes);
          expect([403, 404], r.id).toContain(res.status);
          expect(head.startsWith("%PDF-"), r.id).toBe(false);
          expect(head.startsWith("PK\x03\x04"), r.id).toBe(false);
          expect(text.includes("BEGIN:VCALENDAR"), r.id).toBe(false);
          expect(/^﻿?[^{\n]*,[^\n]*\r\n/.test(text), r.id).toBe(false);
        }
      }
    });
});
