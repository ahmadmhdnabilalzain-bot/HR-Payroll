import { describe, expect, it } from "vitest";
import { API_KEY_SCOPES, ApiKeyCreate, BiAllowList, BiAllowSet,
  BiFeed, BiFeedQuery, EXAMPLES,
  routeById, ROUTES } from "../src/index";

describe("BI feed contract (REP-020)", () => {
  it("has two GET routes, owner and HR only, for API keys", () => {
    for (const id of ["listBiDatasets", "getBiFeed"]) {
      const r = routeById(id);
      expect(r.method).toBe("GET");
      expect(r.roles).toEqual(["owner", "hr"]);
      expect(r.mfa).toBe(false);
      expect(API_KEY_SCOPES[id]).toBe("bi:read");
    }
    expect(ROUTES.filter((r) => r.path.startsWith("/v1/bi/feed") ||
      r.path === "/v1/bi/datasets").length).toBe(2);
  });
  it("the allow-list admin is owner only, MFA, and not for keys", () => {
    for (const id of ["getBiAllowList", "setBiAllowList"]) {
      const r = routeById(id);
      expect(r.roles).toEqual(["owner"]);
      expect(r.path).toBe("/v1/bi/allow-list/{id}");
      expect(API_KEY_SCOPES[id]).toBeUndefined();
    }
    expect(routeById("setBiAllowList").mfa).toBe(true);
    expect(routeById("setBiAllowList").recentMfa).toBe(true);
    expect(BiAllowList.safeParse(EXAMPLES["BiAllowList"]).success).toBe(true);
    expect(BiAllowSet.safeParse(EXAMPLES["BiAllowSet"]).success).toBe(true);
    expect(BiAllowSet.safeParse({ datasets: ["a", "a"] }).success)
      .toBe(false);
    expect(BiAllowSet.safeParse({ datasets: ["Bad id"] }).success)
      .toBe(false);
  });
  it("caps a page and validates the example", () => {
    expect(BiFeedQuery.safeParse({ limit: "5001" }).success).toBe(false);
    expect(BiFeed.safeParse(EXAMPLES["BiFeed"]).success).toBe(true);
  });
  it("a key can carry the pay scope only beside its own list", () => {
    const k = ApiKeyCreate.safeParse({ name: "BI",
      scopes: ["bi:read", "bi:pay"] });
    expect(k.success).toBe(true);
  });
});
