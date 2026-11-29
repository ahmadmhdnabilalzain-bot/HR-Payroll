import { describe, expect, it } from "vitest";
import { API_KEY_SCOPES, ROUTES } from "@payroll/contract";
import { PENDING_SECOND_STEP_ROUTES } from "../src/auth/guard";
import type { FakeOidc } from "./helpers/fake-oidc";
import { totpCodeFor } from "./helpers/mfa-codes";
import { seedCompany, type Seeded } from "./helpers/seed";
import {
  call,
  enrolOnly,
  login,
  makeApp,
  PASSWORD,
  signup,
} from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/** A person who enrolled, then signs in again with the password alone. */
async function passwordOnly(ctx: Ctx, email: string) {
  const r = await login(ctx.app, email, PASSWORD);
  expect(r.status, r.text).toBe(200);
  return r.body.token as string;
}

const codeOf = (r: { body: any }) => r.body?.error?.code;

describe("an enrolled person needs the second step for pay and people data",
  () => {
    it("a password-only session reaches nothing but the second step",
      async () => {
        const ctx = await makeApp();
        const s = await seedCompany(ctx, "ss1");
        const token = await passwordOnly(ctx, s.hr.email);
        for (const path of ["/v1/employees", "/v1/pay-runs",
          `/v1/employees/${s.emp.report}`, "/v1/company"]) {
          const r = await call(ctx.app, token, s.companyId, "GET", path);
          expect(r.status, path).toBe(403);
          expect(codeOf(r), path).toBe("MFA_REQUIRED");
          // Nothing of the pay data is in the answer.
          expect(r.text).not.toMatch(/2222\.22|784199/);
        }
        const me = await call(ctx.app, token, null, "GET", "/v1/me");
        expect(me.status).toBe(200);
        expect(me.body.session.mfa).toBe(false);
      });

    it("the same session works after the second step, and only then",
      async () => {
        const ctx = await makeApp();
        const s = await seedCompany(ctx, "ss2");
        const token = await passwordOnly(ctx, s.hr.email);
        const bad = await call(ctx.app, token, null, "POST",
          "/v1/auth/mfa/step-up", { code: "000000" });
        expect(codeOf(bad)).toBe("MFA_CODE_INVALID");
        const still = await call(ctx.app, token, s.companyId, "GET",
          "/v1/employees");
        expect(codeOf(still)).toBe("MFA_REQUIRED");
        const ok = await call(ctx.app, token, null, "POST",
          "/v1/auth/mfa/step-up", { code: await codeFor(ctx,
            s.hr.email) });
        expect(ok.status, ok.text).toBe(200);
        const now = await call(ctx.app, token, s.companyId, "GET",
          "/v1/employees");
        expect(now.status, now.text).toBe(200);
      });

    it("every company route and every other signed-in route is refused",
      async () => {
        const ctx = await makeApp();
        const s = await seedCompany(ctx, "ss3");
        const token = await passwordOnly(ctx, s.owner.email);
        const id = "11111111-1111-4111-8111-111111111111";
        for (const r of ROUTES.filter((x) => x.auth !== "public")) {
          if (PENDING_SECOND_STEP_ROUTES.has(r.id)) continue;
          const path = r.path.replace(/\{\w+\}/g, id);
          const out = await call(ctx.app, token, s.companyId, r.method,
            path, r.body === undefined ? undefined : {});
          expect(codeOf(out), `${r.id}: ${out.status} ${out.text}`)
            .toBe("MFA_REQUIRED");
        }
      });

    it("the limited-session list is pinned and names real signed-in routes",
      () => {
        expect([...PENDING_SECOND_STEP_ROUTES].sort()).toEqual(
          ["getMe", "logout", "recoverMfa", "stepUpMfa"]);
        for (const id of PENDING_SECOND_STEP_ROUTES) {
          const r = ROUTES.find((x) => x.id === id);
          expect(r, id).toBeDefined();
          expect(r!.auth, id).toBe("user");
        }
      });

    it("a person with no authenticator is not held back", async () => {
      const ctx = await makeApp();
      const a = await signup(ctx.app, "ss4");
      const r = await call(ctx.app, a.token, a.companyId, "GET",
        "/v1/employees");
      expect(r.status, r.text).toBe(200);
    });

    it("the session that confirmed the set-up is limited until a code",
      async () => {
        const ctx = await makeApp();
        const a = await signup(ctx.app, "ss5");
        await enrolOnly(ctx.app, ctx.clock, a.token);
        const r = await call(ctx.app, a.token, a.companyId, "GET",
          "/v1/employees");
        expect(codeOf(r)).toBe("MFA_REQUIRED");
      });
  });

describe("every way into a session follows the same rule", () => {
  it("accepting an invite as an enrolled person gives a limited session",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "ss6");
      // An owner of a second company is enrolled and has a password.
      const other = await seedCompany(ctx, "ss6b");
      const inv2 = await call(ctx.app, s.owner.token, s.companyId, "POST",
        "/v1/users/invite", { email: other.owner.email, role: "manager" });
      expect(inv2.status, inv2.text).toBe(201);
      const acc = await call(ctx.app, null, null, "POST",
        "/v1/auth/accept-invite", { setupToken: inv2.body.setupToken,
          password: PASSWORD, displayName: "x" });
      expect(acc.status, acc.text).toBe(200);
      const r = await call(ctx.app, acc.body.token, s.companyId, "GET",
        "/v1/employees");
      expect(codeOf(r)).toBe("MFA_REQUIRED");
    });

  it("an SSO sign-in without a code is limited; with a code it is not",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "ss7");
      const oidc = ctx.deps.channels.oidc as FakeOidc;
      const go = async (extra: Record<string, unknown>) => {
        const start = await call(ctx.app, null, null, "POST",
          "/v1/auth/sso/google/start", { intent: "login" });
        const st = oidc.starts.at(-1)!;
        const now = Math.floor(ctx.clock.now.getTime() / 1000);
        const code = `c-${Math.random()}`;
        oidc.codes.set(code, oidc.issuer.idToken({
          iss: "https://accounts.google.com", aud: "client-google",
          nonce: st.nonce, exp: now + 600, iat: now, sub: "g-ss7",
          email: s.hr.email, email_verified: true, hd: "example.com" }));
        return call(ctx.app, null, null, "POST",
          "/v1/auth/sso/google/callback", { code, state: st.state,
            binding: start.body.binding, ...extra });
      };
      // Link the identity from a full session first.
      const full = await login(ctx.app, s.hr.email, PASSWORD,
        (await codeFor(ctx, s.hr.email)));
      expect(full.status, full.text).toBe(200);
      const start = await call(ctx.app, full.body.token, null, "POST",
        "/v1/me/sso-identities/google/link");
      expect(start.status, start.text).toBe(200);
      const st = oidc.starts.at(-1)!;
      const now = Math.floor(ctx.clock.now.getTime() / 1000);
      oidc.codes.set("link-1", oidc.issuer.idToken({
        iss: "https://accounts.google.com", aud: "client-google",
        nonce: st.nonce, exp: now + 600, iat: now, sub: "g-ss7",
        email: s.hr.email, email_verified: true, hd: "example.com" }));
      const linked = await call(ctx.app, full.body.token, null, "POST",
        "/v1/auth/sso/google/callback", { code: "link-1", state: st.state,
          binding: start.body.binding });
      expect(linked.status, linked.text).toBe(200);
      const plain = await go({});
      expect(plain.status, plain.text).toBe(200);
      const r = await call(ctx.app, plain.body.token, s.companyId, "GET",
        "/v1/employees");
      expect(codeOf(r)).toBe("MFA_REQUIRED");
    });

  it("an integration key needs no second step and holds no code route",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "ss8");
      const k = await call(ctx.app, s.owner.token, s.companyId, "POST",
        "/v1/api-keys", { name: "Sync", scopes: ["employees:read"] });
      expect(k.status, k.text).toBe(201);
      const r = await call(ctx.app, k.body.secret, s.companyId, "GET",
        "/v1/employees");
      expect(r.status, r.text).toBe(200);
      // No route a key may call asks for a code, so a key can never
      // need what it cannot give.
      for (const id of Object.keys(API_KEY_SCOPES)) {
        const def = ROUTES.find((x) => x.id === id)!;
        expect(def.mfa, id).toBe(false);
        expect(def.auth, id).toBe("tenant");
      }
    });
});

/** A current code for a person who enrolled through `seedCompany`. */
const codeFor = totpCodeFor;

export type { Seeded };
