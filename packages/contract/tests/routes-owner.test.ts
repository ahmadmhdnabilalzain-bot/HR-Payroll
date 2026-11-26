import { describe, expect, it } from "vitest";
import { OWNER_ROUTES, ROUTES, SignedMoney } from "../src/index";

/** Plan 11's route ids, in order; each task appends its own. */
const OWNER_ROUTE_IDS: string[] = [
  "getPayRunGate", "acknowledgeGateFinding", "listContractSalaries",
  "createContractSalary",
  "replayPayRun",
  "listDeadlines", "downloadDeadlinesIcs", "listFilings", "putFiling",
  "getComplianceScore",
  "verifyPayslip", "downloadPayslipPdf", "listVerificationKeys",
  "rotateVerificationKey", "revokeVerificationKey",
  "createCorrection", "listCorrections", "getCorrection",
  "cancelCorrection", "downloadCorrectionDelta",
  "listReportDatasets", "runReport", "listReportDefinitions",
  "createReportDefinition", "updateReportDefinition", "exportReport",
  "listReportExports", "downloadReportExport", "listReportSchedules",
  "createReportSchedule", "updateReportSchedule",
  "listEvidence", "addEvidence", "downloadEvidence", "getAuditReadiness",
  "confirmReadinessItem", "generateInspectionPack", "listInspectionPacks",
  "downloadInspectionPack",
  "getOwnerBrief",
];

/** Public owner routes (Task 6 adds verifyPayslip). */
const PUBLIC_OWNER: string[] = ["verifyPayslip"];

describe("OWNER_ROUTES", () => {
  it("lists exactly the Plan 11 ids", () => {
    expect(OWNER_ROUTES.map((r) => r.id)).toEqual(OWNER_ROUTE_IDS);
  });
  it("every owner route is a tenant route except the public verify",
    () => {
      for (const r of OWNER_ROUTES) {
        expect(r.auth, r.id).toBe(PUBLIC_OWNER.includes(r.id) ? "public"
          : "tenant");
      }
    });
  it("ROUTES ends with OWNER_ROUTES", () => {
    const tail = ROUTES.slice(ROUTES.length - OWNER_ROUTES.length);
    expect(tail.map((r) => r.id)).toEqual(OWNER_ROUTES.map((r) => r.id));
  });
  it("no (method, path) pair repeats in ROUTES", () => {
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("SignedMoney", () => {
  it("accepts signed two-decimal amounts, never -0.00", () => {
    for (const ok of ["-12.00", "0.00", "12.50"]) {
      expect(SignedMoney.safeParse(ok).success, ok).toBe(true);
    }
    for (const bad of ["-0.00", "12", "--1.00", "+1.00"]) {
      expect(SignedMoney.safeParse(bad).success, bad).toBe(false);
    }
  });
});
