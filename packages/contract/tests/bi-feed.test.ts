import { describe, expect, it } from "vitest";
import { API_KEY_SCOPES, ApiKeyCreate, BiFeed, BiFeedQuery, EXAMPLES,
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
    expect(ROUTES.filter((r) => r.path.startsWith("/v1/bi/")).length)
      .toBe(2);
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
