import {
  EINVOICE_PROVIDER_NOTE,
  FINE_EXPOSURE_NOTE,
  routeById,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { asUser, seedVat } from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const PATH = "/v1/einvoicing/readiness";
const body = (over: Record<string, unknown> = {}) => ({
  providerName: null, appointedOn: null, contractReference: null,
  testExchangeOn: null, liveOn: null, steps: {}, expectedVersion: 0,
  ...over });

describe("e-invoicing readiness", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-11-26T08:00:00.000Z" });
    s = await seedCompany(ctx, "einr");
    await seedVat(ctx, s);
  });
  const hr = () => asUser(ctx, s, s.hr);

  it("readiness_defaults", async () => {
    const r = await hr()("GET", PATH);
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ version: 0, band: "small",
      providerNote: EINVOICE_PROVIDER_NOTE,
      exposureNote: FINE_EXPOSURE_NOTE, provider: null });
    expect(r.body.steps).toHaveLength(7);
    expect(r.body.steps.every((x: { done: boolean }) => !x.done))
      .toBe(true);
  });

  it("vat_late_fines_shown_unsourced (Review Focus 5)", async () => {
    const r = await hr()("GET", PATH);
    for (const e of Object.values(r.body.exposure) as
      { status: string; amount?: string }[]) {
      if (e.amount !== undefined) expect(e.status).toBe("computed");
    }
    expect(r.body.exposure.ftaReporting.status).toBe("not-assessed");
    expect(JSON.stringify(r.body.exposure.ftaReporting))
      .not.toContain("0.00");
    const p = await hr()("GET", "/v1/vat/parameters");
    const vat = p.body.params.filter((x: { packId: string }) =>
      x.packId === "ae-vat");
    for (const key of ["lateFilingFineFils", "latePaymentFirstBps"]) {
      expect(vat.find((x: { key: string }) => x.key === key))
        .toMatchObject({ value: null, status: "unsourced" });
    }
  });

  it("readiness_owner_put", async () => {
    const h = await hr()("PUT", PATH, body());
    expect(h.body.error.code).toBe("FORBIDDEN");
    const r = await asUser(ctx, s, s.owner)("PUT", PATH, body({
      providerName: "Example ASP", appointedOn: "2027-02-01",
      steps: { "provider-shortlisted": true } }));
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ version: 1, provider: {
      name: "Example ASP", appointedOn: "2027-02-01" } });
    expect(r.body.exposure.appointment).toEqual({ status: "none" });
    expect(r.body.steps.find((x: { id: string }) =>
      x.id === "provider-shortlisted").done).toBe(true);
    const stale = await asUser(ctx, s, s.owner)("PUT", PATH, body());
    expect(stale.body.error.code).toBe("READINESS_VERSION_CONFLICT");
    const a = await asUser(ctx, s, s.owner)("GET",
      "/v1/audit-events?limit=10");
    const ev = a.body.items.find((e: { action: string }) =>
      e.action === "einvoice.readiness.updated");
    expect(Object.keys(ev.data)).toEqual(["changed"]);
    expect(JSON.stringify(ev)).not.toContain("Example ASP");
  });

  it("appointed_needs_provider", async () => {
    const r = await asUser(ctx, s, s.owner)("PUT", PATH, body({
      appointedOn: "2026-11-01", expectedVersion: 1 }));
    expect(r.status).toBe(400);
    expect(r.body.error.detail.fields).toContain("body.appointedOn");
  });

  it("readiness_roles", async () => {
    for (const u of [s.manager, s.employee]) {
      for (const id of ["getEinvoicingReadiness",
        "putEinvoicingReadiness"]) {
        const d = routeById(id);
        const r = await asUser(ctx, s, u)(d.method, d.path,
          d.method === "GET" ? undefined : body());
        expect(r.status, id).toBe(403);
      }
    }
  });
});
