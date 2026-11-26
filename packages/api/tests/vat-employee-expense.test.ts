import { DEC17_NOTE, routeById } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import {
  asUser,
  seedVatWithClaim,
  type VatClaimSeed,
} from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";
import { sale } from "./helpers/vat-docs";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const NOV = "2026-11-26T08:00:00.000Z";

const TRANSPORT_ALL = { "free-to-employee": true,
  "contract-or-documented-policy": true, "business-journeys-only": true,
  "no-cash-alternative": true };

describe("Decision 17 assessments", () => {
  let ctx: Ctx;
  let s: Seeded;
  let v: VatClaimSeed;
  let doc: string;
  const hr = () => asUser(ctx, s, s.hr);
  const path = () => `/v1/vat/documents/${doc}/employee-expense`;
  const put = (body: unknown) => hr()("PUT", path(), body);
  beforeAll(async () => {
    ctx = await makeApp({ start: NOV });
    s = await seedCompany(ctx, "d17");
    v = await seedVatWithClaim(ctx, s);
    const imp = await hr()("POST", "/v1/vat/documents/import-expenses",
      { from: "2026-10-01", to: "2026-10-31" });
    expect(imp.body.created).toBe(1);
    const list = await hr()("GET", "/v1/vat/documents?source=expense-claim");
    doc = list.body.items[0].id;
  });

  it("catalogue_six_cases", async () => {
    const r = await hr()("GET", "/v1/vat/employee-expense-cases");
    expect(r.status, r.text).toBe(200);
    expect(r.body.cases).toHaveLength(6);
    const parking = r.body.cases.find((c: { case: string }) =>
      c.case === "parking");
    expect(parking.needsDocumentedPolicy).toBe(true);
    expect(parking.sourceNote).toContain("Decision 17");
    expect(r.body.note).toBe(DEC17_NOTE);
  });

  it("get_before_put_404", async () => {
    const r = await hr()("GET", path());
    expect(r.status).toBe(404);
  });

  it("assessment_conditions_met", async () => {
    const r = await put({ case: "transport", attestations: TRANSPORT_ALL,
      policyReference: "HR-POL-1" });
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ documentId: doc, case: "transport",
      outcome: "conditions-met", unmet: [], unknown: [],
      policyReference: "HR-POL-1", packVersion: "2026-10-01",
      claimedVat: null, mismatch: false, note: DEC17_NOTE });
    const d = await hr()("GET", `/v1/vat/documents/${doc}`);
    expect(d.body.claimedVat).toBeNull();
    const got = await hr()("GET", path());
    expect(got.body.outcome).toBe("conditions-met");
  });

  it("policy_reference_required", async () => {
    const body = { case: "parking", attestations: {
      "documented-parking-policy": true } };
    const r = await put(body);
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("POLICY_REFERENCE_REQUIRED");
    expect(r.body.error.detail.conditions).toEqual(
      ["documented-parking-policy"]);
    const ok = await put({ ...body, policyReference: "HR-POL-7 v2" });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.outcome).toBe("not-assessed");
  });

  it("mismatch_flagged", async () => {
    const p = await hr()("PATCH", `/v1/vat/documents/${doc}`,
      { claimedVat: "5.00" });
    expect(p.status, p.text).toBe(200);
    const r = await put({ case: "transport", attestations: {
      ...TRANSPORT_ALL, "no-cash-alternative": false },
    policyReference: "HR-POL-1" });
    expect(r.body).toMatchObject({ outcome: "condition-not-met",
      claimedVat: "5.00", mismatch: true });
    const d = await hr()("GET", `/v1/vat/documents/${doc}`);
    expect(d.body.claimedVat).toBe("5.00");
  });

  it("before_october_not_assessed", async () => {
    const r = await put({ case: "transport", attestations: TRANSPORT_ALL,
      policyReference: "HR-POL-1", expenseDate: "2026-09-15" });
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ outcome: "not-assessed",
      packVersion: null });
    expect(r.body.reason).toContain("not in force");
  });

  it("sale_document_refused", async () => {
    const d = await hr()("POST", "/v1/vat/documents",
      sale(v.categories.stdSales, { documentNumber: "D17-S" }));
    const r = await hr()("PUT",
      `/v1/vat/documents/${d.body.id}/employee-expense`,
      { case: "transport", attestations: {} });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("ASSESSMENT_NOT_PURCHASE");
  });

  it("unknown_condition_422", async () => {
    const r = await put({ case: "transport", attestations: {
      "documented-parking-policy": true }, policyReference: "X" });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("UNKNOWN_CONDITION");
  });

  it("audit_has_no_attestations", async () => {
    const r = await asUser(ctx, s, s.owner)("GET",
      "/v1/audit-events?limit=50");
    const ev = r.body.items.filter((e: { action: string }) =>
      e.action === "vat.assessment.updated");
    expect(ev.length).toBeGreaterThan(0);
    expect(Object.keys(ev[0].data).sort()).toEqual(
      ["outcome", "vatDocumentId"]);
    const text = JSON.stringify(ev);
    expect(text).not.toContain("no-cash-alternative");
    expect(text).not.toContain("HR-POL");
  });

  it("assessment_roles", async () => {
    for (const u of [s.manager, s.employee]) {
      for (const id of ["listEmployeeExpenseCases",
        "getEmployeeExpenseAssessment", "putEmployeeExpenseAssessment"]) {
        const d = routeById(id);
        const r = await asUser(ctx, s, u)(d.method,
          d.path.replace("{id}", doc), d.method === "GET" ? undefined
            : { case: "transport", attestations: {} });
        expect(r.status, id).toBe(403);
      }
    }
  });
});
