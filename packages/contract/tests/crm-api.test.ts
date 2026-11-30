import { describe, expect, it } from "vitest";
import {
  CRM_ROUTES,
  CrmOppCreate,
  CrmQuoteCreate,
  CrmSettingsPut,
  ERROR_STATUS,
  ROUTES,
} from "../src/index";

const ID = "7c0e0f84-0000-4000-8000-000000000c01";

describe("CRM API contract", () => {
  it("every CRM route is in ROUTES, once, under /v1/crm", () => {
    for (const r of CRM_ROUTES) {
      expect(ROUTES.filter((x) => x.id === r.id)).toHaveLength(1);
      expect(r.path.startsWith("/v1/crm/")).toBe(true);
    }
    expect(new Set(CRM_ROUTES.map((r) => `${r.method} ${r.path}`)).size)
      .toBe(CRM_ROUTES.length);
  });

  it("its refusals have statuses and MODULE_OFF is 403", () => {
    expect(ERROR_STATUS.MODULE_OFF).toBe(403);
    expect(ERROR_STATUS.CRM_STAGE_GATE).toBe(422);
    expect(ERROR_STATUS.CRM_NOT_FOUND).toBe(404);
  });

  it("amounts are whole fils: no fraction, no negative, capped", () => {
    const ok = { name: "X", offerType: "card", closeBy: "2026-12-01" };
    expect(CrmOppCreate.safeParse({ ...ok, value: 100 }).success)
      .toBe(true);
    for (const value of [1.5, -1, 1_000_000_000_001]) {
      expect(CrmOppCreate.safeParse({ ...ok, value }).success).toBe(false);
    }
  });

  it("a quote body drops totals a client sends", () => {
    const r = CrmQuoteCreate.parse({ oppId: ID, total: 1, state: "sent",
      lines: [{ offerType: "card", description: "d", qtyMilli: 1000,
        unit: 5, total: 9 }] });
    expect(r).not.toHaveProperty("total");
    expect(r).not.toHaveProperty("state");
    expect(r.lines[0]).not.toHaveProperty("total");
    expect(r.lines[0]!.discountBp).toBe(0);
  });

  it("settings take only the edit keys the template schema names", () => {
    expect(CrmSettingsPut.safeParse({ templateId: "generic" }).success)
      .toBe(true);
    expect(CrmSettingsPut.safeParse({ templateId: "generic",
      edits: { vocabulary: {} } }).success).toBe(false);
  });
});
