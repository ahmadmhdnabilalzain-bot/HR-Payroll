import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { rateLimit } from "../src/http/rate-limit";
import {
  HEAVY_ROUTES,
  limitClassOf,
  PRODUCTION_REQUEST_LIMITS,
} from "../src/http/request-limits";
import { call, makeApp, signup } from "./helpers/test-app";
import { createTestDb } from "./helpers/test-db";

/**
 * SEC-017: behaviour of the built controls (docs/ops/server-hardening.md
 * names this file as evidence). Limits are counted in the database, so
 * these run on the test database, not on an in-memory map.
 */
describe("the signed-in limiter", () => {
  it("counts per fixed minute, refuses with Retry-After, then resets",
    async () => {
      const db = await createTestDb();
      const ctx = await makeApp({ db });
      const acct = await signup(ctx.app, "window");
      const limit = { name: "demo-window", perUser: 2, perCompany: 9 };
      const hit = () => withTenant(db, { companyId: acct.companyId,
        userId: acct.userId }, (tx) => {
        const { db: _db, ...hd } = ctx.deps;
        return rateLimit(tx, hd, acct.companyId, acct.userId, limit);
      });
      expect(await hit()).toBeNull();
      expect(await hit()).toBeNull();
      const refused = await hit();
      expect(refused).toMatchObject({ code: "RATE_LIMITED" });
      expect(refused!.retryAfterSeconds).toBeGreaterThanOrEqual(1);
      expect(refused!.retryAfterSeconds).toBeLessThanOrEqual(60);
      ctx.clock.advance(61_000);
      expect(await hit()).toBeNull();
    });

  it("the route gate answers 429 with Retry-After on the wire",
    async () => {
      const ctx = await makeApp({ requestLimits: {
        read: { name: "req-read", perUser: 3, perCompany: 50 } } });
      const acct = await signup(ctx.app, "gate");
      let last = 200;
      let retry: string | null = null;
      for (let i = 0; i < 8 && last === 200; i++) {
        const r = await call(ctx.app, acct.token, acct.companyId, "GET",
          "/v1/employees");
        last = r.status;
        retry = r.headers.get("retry-after");
      }
      expect(last).toBe(429);
      expect(Number(retry)).toBeGreaterThanOrEqual(1);
    });
});

describe("the request limit classes", () => {
  it("production numbers are set, heavy is the tightest", () => {
    const p = PRODUCTION_REQUEST_LIMITS;
    expect(p.heavy.perUser).toBeLessThan(p.write.perUser);
    expect(p.write.perUser).toBeLessThan(p.read.perUser);
    expect(HEAVY_ROUTES.has("verifyAuditChain")).toBe(true);
  });

  it("a GET is read, a POST is write, a body-limited route is heavy",
    () => {
      const base = { id: "x", path: "/v1/x" } as never;
      expect(limitClassOf({ ...(base as object), method: "GET" } as never,
        false)).toBe("read");
      expect(limitClassOf({ ...(base as object), method: "POST" } as never,
        false)).toBe("write");
      expect(limitClassOf({ ...(base as object), method: "POST",
        bodyLimit: 5 } as never, false)).toBe("heavy");
    });
});

describe("the body limit", () => {
  it("a body over 1 MiB is a 413 PAYLOAD_TOO_LARGE", async () => {
    const ctx = await makeApp();
    const r = await call(ctx.app, null, null, "POST", "/v1/auth/login",
      { email: "a@b.co", password: "x".repeat(1024 * 1024 + 10) });
    expect(r.status).toBe(413);
  });
});
