import { describe, expect, it } from "vitest";
import {
  call,
  enableMfa,
  enrolOnly,
  login,
  makeApp,
  PASSWORD,
  signup,
} from "./helpers/test-app";

/**
 * Security review 1: a stolen owner password (a session without a
 * code) must not plant a second owner, or change anything an MFA
 * session guards.
 */
async function world() {
  const ctx = await makeApp();
  const a = await signup(ctx.app, "stepup");
  const code = await enrolOnly(ctx.app, ctx.clock, a.token);
  // The password alone: a session with no code.
  const weak = await login(ctx.app, a.email, PASSWORD);
  expect(weak.status).toBe(200);
  return { ctx, a, code, weak: weak.body.token as string };
}

describe("owner-only writes need a code", () => {
  it("a password-only session cannot invite an owner", async () => {
    const { ctx, a, code, weak } = await world();
    const r = await call(ctx.app, weak, a.companyId, "POST",
      "/v1/users/invite", { email: "plant@example.com", role: "owner" });
    expect(r.status, r.text).toBe(403);
    expect(r.body.error.code).toBe("MFA_REQUIRED");
    // Nothing was planted: the owner (with a code) still sees one user.
    ctx.clock.advance(60_000);
    const strong = await login(ctx.app, a.email, PASSWORD, code());
    expect(strong.status, strong.text).toBe(200);
    const rows = await call(ctx.app, strong.body.token, a.companyId, "GET",
      "/v1/users");
    expect(rows.body.items).toHaveLength(1);
  });

  it("the six other owner-only writes refuse it too", async () => {
    const { ctx, a, weak } = await world();
    const id = "00000000-0000-4000-8000-000000000001";
    const calls: [string, string, unknown][] = [
      ["PATCH", "/v1/company", { name: "Changed" }],
      ["PUT", "/v1/document-settings", {}],
      ["POST", `/v1/letter-templates/${id}/versions/${id}/native-review`,
        { reviewerName: "x" }],
      ["PUT", "/v1/emiratisation/settings", {}],
      ["POST", `/v1/webhook-endpoints/${id}/test`, undefined],
      ["POST", `/v1/webhook-deliveries/${id}/redeliver`, undefined],
    ];
    for (const [method, path, body] of calls) {
      const r = await call(ctx.app, weak, a.companyId, method, path, body);
      expect(r.status, `${method} ${path} ${r.text}`).toBe(403);
      expect(r.body.error.code, path).toBe("MFA_REQUIRED");
    }
  });

  it("an MFA session still invites, and the invite is accepted",
    async () => {
      const ctx = await makeApp();
      const a = await signup(ctx.app, "stepok");
      const m = await enableMfa(ctx.app, ctx.clock, a);
      const r = await call(ctx.app, m.token, a.companyId, "POST",
        "/v1/users/invite", { email: "ok@example.com", role: "hr" });
      expect(r.status, r.text).toBe(201);
    });
});
