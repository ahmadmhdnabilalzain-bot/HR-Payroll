import { describe, expect, it, vi } from "vitest";
import * as password from "../src/auth/password";
import { scryptGate } from "../src/auth/password";
import { withTenant } from "../src/db/tenant";
import { networkOf } from "../src/http/client-ip";
import {
  call,
  enableMfa,
  makeApp,
  PASSWORD,
  signup,
  type Res,
} from "./helpers/test-app";

/** Security review 2 and 3, part 2: full tables, the code delay. */
const xff = (ip: string) => ({ "x-forwarded-for": ip });
const WRONG = "wrong password!!";

function login(ctx: Awaited<ReturnType<typeof makeApp>>, ip: string,
  email: string, pw = PASSWORD, totp?: string): Promise<Res> {
  return call(ctx.app, null, null, "POST", "/v1/auth/login",
    { email, password: pw, ...(totp ? { totp } : {}) }, xff(ip));
}

const shape = (r: Res) => ({ status: r.status,
  error: { ...r.body.error, requestId: "" } });

describe("a full table keeps delayed entries and still serves new callers",
  () => {
    it("a flood of fresh keys neither frees the attacker nor blocks others",
      async () => {
        const ctx = await makeApp({ trustProxyHops: 1,
          authLimits: { maxKeys: 6 } });
        const a = await signup(ctx.app, "evict");
        // The attacker is delayed at one address.
        for (let i = 0; i < 5; i++) await login(ctx, "192.0.2.80", a.email,
          WRONG);
        // Flood: far more keys than the tables hold.
        for (let i = 0; i < 40; i++) {
          const r = await login(ctx, `203.0.113.${i + 1}`,
            `u${i}@example.com`, WRONG);
          expect(r.status).toBe(401);
        }
        // A fresh, legitimate address still signs in.
        expect((await login(ctx, "198.51.100.77", a.email)).status)
          .toBe(200);
        // The delayed entry was not evicted to make room.
        ctx.logs.length = 0;
        expect((await login(ctx, "192.0.2.80", a.email)).status).toBe(401);
        expect(ctx.logs.filter((l) => l.event === "auth.login-held"))
          .toHaveLength(1);
      });

    it("with every entry hot, new callers share a coarse bucket, not a 429",
      async () => {
        const ctx = await makeApp({ trustProxyHops: 1,
          authLimits: { maxKeys: 3, perIpPerMinute: 1 } });
        const a = await signup(ctx.app, "hot");
        // Three addresses at their limit make every entry hot.
        for (let i = 1; i <= 3; i++) {
          await login(ctx, `192.0.2.${i}`, a.email);
          await login(ctx, `192.0.2.${i}`, a.email);
        }
        expect((await login(ctx, "198.51.100.1", a.email)).status)
          .toBe(200);
      });
  });

describe("the address gate runs first", () => {
  it("a refused request makes no (account, address) entry",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { maxKeys: 4, perIpPerMinute: 1 } });
      const a = await signup(ctx.app, "gate");
      expect((await login(ctx, "192.0.2.90", a.email)).status).toBe(200);
      // Over the address limit: refused before a pair entry is made.
      expect((await login(ctx, "192.0.2.90", "x@example.com")).status)
        .toBe(429);
      expect(ctx.logs.filter((l) => l.event === "auth.login-held"))
        .toHaveLength(0);
    });
});
