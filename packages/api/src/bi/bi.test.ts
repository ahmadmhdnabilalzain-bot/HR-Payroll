import { describe, expect, it } from "vitest";
import { BiFeed, BiFeedQuery } from "@payroll/contract";
import { feedCsv, feedJson } from "./format";
import { planFeed } from "./plan";
import type { FeedPrincipal } from "./port";
import { FIXTURE_DATASETS as SETS, fixtureProvider } from "./fixture";
import { authenticateApiKey } from "../apikeys/auth";
import { routeById } from "@payroll/contract";

const P: FeedPrincipal = { scopes: ["bi:read"], creatorRole: "hr",
  allowed: ["headcount", "assets"] };
const q = (o: object = {}) => BiFeedQuery.parse(o);
const code = (f: () => unknown) => {
  try { f(); } catch (e) { return e as { code: string; detail?: object }; }
  return null;
};
const rows = (id: string) => fixtureProvider.rows(id, { companyId: "c" });

describe("planFeed", () => {
  it("drops pay columns without the pay scope", () => {
    const pl = planFeed(SETS, P, "headcount", q());
    expect(pl.columns.map((c) => c.id)).toEqual(["number", "department"]);
    expect(pl.masked).toEqual(["netPay"]);
  });
  it("keeps pay only for HR or owner with bi:pay", () => {
    for (const r of ["hr", "owner"]) {
      const pl = planFeed(SETS, { ...P, creatorRole: r,
        scopes: ["bi:read", "bi:pay"] }, "headcount", q());
      expect(pl.masked).toEqual([]);
    }
    const mgr = planFeed(SETS, { ...P, creatorRole: "manager",
      scopes: ["bi:read", "bi:pay"] }, "headcount", q());
    expect(mgr.masked).toEqual(["netPay"]);
  });
  it("refuses an explicit pay column without the right to it", () => {
    const e = code(() => planFeed(SETS, P, "headcount",
      q({ columns: "number,netPay" })));
    expect(e?.code).toBe("SCOPE_MISSING");
    expect(e?.detail).toEqual({ reason: "pay-scope-required" });
  });
  it("refuses the IT seat even with every scope", () => {
    const e = code(() => planFeed(SETS, { ...P, creatorRole: "it",
      scopes: ["bi:read", "bi:pay"] }, "headcount", q()));
    expect(e?.code).toBe("FORBIDDEN");
  });
  it("needs the scope and the allow-list", () => {
    expect(code(() => planFeed(SETS, { ...P, scopes: [] }, "assets",
      q()))?.code).toBe("SCOPE_MISSING");
    const e = code(() => planFeed(SETS, { ...P, allowed: ["assets"] },
      "headcount", q()));
    expect(e?.detail).toEqual({ reason: "dataset-not-allowed" });
    expect(code(() => planFeed(SETS, { ...P, allowed: [] }, "assets",
      q()))?.code).toBe("SCOPE_MISSING");
    expect(code(() => planFeed(SETS, P, "nope", q()))?.code)
      .toBe("NOT_FOUND");
  });
  it("caps the limit in the query schema", () => {
    expect(BiFeedQuery.safeParse({ limit: "5001" }).success).toBe(false);
    expect(BiFeedQuery.safeParse({ limit: "5000" }).success).toBe(true);
  });
});

describe("feed formatter", () => {
  it("json envelope validates and pages", async () => {
    const pl = planFeed(SETS, P, "headcount", q({ limit: "2" }));
    const j = feedJson(pl, await rows("headcount"), "2026-11-30T08:00:00.000Z");
    expect(BiFeed.parse(j).rowCount).toBe(2);
    expect(j.nextCursor).toBe("2");
    expect(JSON.stringify(j)).not.toContain("9000.50");
    const p2 = planFeed(SETS, P, "headcount", q({ limit: "2",
      cursor: "2" }));
    expect(feedJson(p2, await rows("headcount"), "x").nextCursor).toBeNull();
  });
  it("csv drops pay and guards formulas", async () => {
    const pl = planFeed(SETS, P, "headcount", q());
    const t = feedCsv(pl, await rows("headcount"));
    expect(t).toContain("number,department\r\n");
    expect(t).toContain("'=HYPERLINK(1)");
    expect(t).not.toContain("9000");
    const a = feedCsv(planFeed(SETS, P, "assets", q()),
      await rows("assets"));
    expect(a).toContain("'+cmd");
  });
});

describe("token authentication", () => {
  it("a revoked token gets the one 401", async () => {
    const row = { key_id: "0123456789abcdef", service_user_id: "u",
      scopes: ["bi:read"], rate_limit_per_minute: 60, status: "revoked",
      secret_hash: "x", prev_secret_hash: null, prev_valid_until: null,
      expires_at: null, last_used_at: null };
    const enter = (async (_t: unknown, fn: (tx: unknown) => unknown) =>
      fn({ query: async () => [row] })) as never;
    const bearer = `hrk_0123456789abcdef_${"a".repeat(43)}`;
    const deps = { now: () => new Date("2026-11-30T08:00:00Z") } as never;
    const c = "7b1e0f84-0000-4000-8000-000000000f01";
    await expect(authenticateApiKey(enter, deps, routeById("getBiFeed"),
      bearer, c)).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });
});
