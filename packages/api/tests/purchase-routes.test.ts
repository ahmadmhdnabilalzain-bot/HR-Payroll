import {
  PurchaseMatchResult,
  PurchaseQuoteComparison,
  PurchaseRouteResult,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { PURCHASE_BODIES } from "./helpers/conformance-purchase";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/** The stateless purchase calculations, through the app. */
describe("purchase routes", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "pur");
  });
  const post = (path: string, body: unknown, token = s.employee.token) =>
    call(ctx.app, token, s.companyId, "POST", path, body);

  it("matches a bill within tolerance", async () => {
    const r = await post("/v1/purchase/match", PURCHASE_BODIES.match);
    expect(r.status, r.text).toBe(200);
    const out = PurchaseMatchResult.parse(r.body);
    expect(out.status).toBe("within-tolerance");
    expect(out.lines[0]?.flags).toEqual(["price-up"]);
    expect(out.netVarianceFils).toBe(400);
  });

  it("compares quotes and recommends the cheapest", async () => {
    const r = await post("/v1/purchase/quotes/compare",
      PURCHASE_BODIES.quotes);
    expect(r.status, r.text).toBe(200);
    const out = PurchaseQuoteComparison.parse(r.body);
    expect(out.recommendedId).toBe("S1");
    expect(out.quotes.map((q) => q.rank)).toEqual([1, 2]);
    expect(out.bestByLine).toEqual({ L1: "S1" });
  });

  it("answers the sign-off route", async () => {
    const r = await post("/v1/purchase/route", PURCHASE_BODIES.route,
      s.owner.token);
    expect(r.status, r.text).toBe(200);
    expect(PurchaseRouteResult.parse(r.body)).toEqual({
      steps: ["department-head", "finance-officer"] });
  });

  it("refuses a bad body and an overflowing figure", async () => {
    const neg = await post("/v1/purchase/route",
      { ...PURCHASE_BODIES.route, amountFils: -1 });
    expect(neg.status).toBe(400);
    const huge = await post("/v1/purchase/match", { ...PURCHASE_BODIES.match,
      lines: [{ ...PURCHASE_BODIES.match.lines[0], billedMilli: 1e9,
        receivedMilli: 1e9, billedUnit: 1e12 }] });
    expect(huge.status, huge.text).toBe(400);
    expect(huge.body.error?.code ?? huge.body.code)
      .toBe("VALIDATION_FAILED");
  });

  it("needs a signed-in member of the company", async () => {
    const r = await call(ctx.app, null, s.companyId, "POST",
      "/v1/purchase/route", PURCHASE_BODIES.route);
    expect(r.status).toBe(401);
  });
});
