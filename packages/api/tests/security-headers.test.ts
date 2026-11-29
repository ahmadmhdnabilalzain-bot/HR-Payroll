import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { securityHeaders } from "../src/http/security-headers";
import { call, makeApp, signup } from "./helpers/test-app";

/** Review finding 6 and deployment gap 8: headers on every answer. */
const BASE: Record<string, string> = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "strict-transport-security": "max-age=31536000",
};

function expectBase(h: Headers) {
  for (const [k, v] of Object.entries(BASE)) expect(h.get(k), k).toBe(v);
  expect(h.get("permissions-policy")).toContain("geolocation=()");
}

describe("API security headers", () => {
  it("a 200, a 401, a 404 and a 429 all carry them", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { perIpPerMinute: 1 } });
    const a = await signup(ctx.app, "headers");
    const ok = await call(ctx.app, a.token, null, "GET", "/v1/me");
    expect(ok.status).toBe(200);
    expectBase(ok.headers);
    const denied = await call(ctx.app, "no-such-token-123456", null,
      "GET", "/v1/me");
    expect(denied.status).toBe(401);
    expectBase(denied.headers);
    const none = await call(ctx.app, null, null, "GET", "/v1/nothing-here");
    expect(none.status).toBe(404);
    expectBase(none.headers);
    const body = { email: a.email, password: a.password };
    const x = { "x-forwarded-for": "192.0.2.1" };
    await call(ctx.app, null, null, "POST", "/v1/auth/login", body, x);
    const limited = await call(ctx.app, null, null, "POST",
      "/v1/auth/login", body, x);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).not.toBeNull();
    expectBase(limited.headers);
  });

  it("a handler's own value wins (downloads keep their sandbox)",
    async () => {
      const app = new Hono();
      app.use("*", securityHeaders());
      app.get("/file", (c) => {
        c.header("Content-Security-Policy", "sandbox; default-src 'none'");
        c.header("Cache-Control", "private, max-age=60");
        return c.text("x");
      });
      const r = await app.request("/file");
      expect(r.headers.get("content-security-policy"))
        .toBe("sandbox; default-src 'none'");
      expect(r.headers.get("cache-control")).toBe("private, max-age=60");
      expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    });
});
