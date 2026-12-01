import { describe, expect, it } from "vitest";
import { decide, demoToken, freshNonce, type SsoAttempt }
  from "../../src/sso/flow";
import { ssoAudit } from "../../src/sso/audit";
import { reduceSso, SSO_INITIAL, type SsoAction } from "../../src/sso/state";

const NONCE = freshNonce(new Uint8Array(16).fill(0xcd));
const ISSUER = "https://login.zarqan-demo.example";
const APP = "mubinflow-demo-web";
const account = { id: "mapped" as const, email: "staff.one@zarqan-demo.test" };
const base: SsoAttempt = {
  account,
  returned: freshNonce(new Uint8Array(16).fill(0x02)),
  expected: NONCE,
  token: demoToken(account, ISSUER, APP),
  issuer: ISSUER,
  claim: "email",
  audience: APP,
  domains: ["zarqan-demo.test"],
  directory: { "staff.one@zarqan-demo.test": { personId: "p1",
    active: true } },
};

/**
 * The wrong-state refusal is checked here, directly: the demo identity
 * provider echoes the state the sign-in started with, so a different
 * value is reached through the decision, not the screen.
 */
describe("single sign-on decision", () => {
  it("refuses a returned state that does not match", () => {
    expect(decide(base)).toEqual({ ok: false, reason: "state-mismatch" });
  });

  it("refuses when the sign-in never started", () => {
    expect(decide({ ...base, returned: "", expected: "" }))
      .toEqual({ ok: false, reason: "state-mismatch" });
  });

  it("allows a matching state for a mapped, active person", () => {
    expect(decide({ ...base, returned: NONCE }))
      .toEqual({ ok: true, personId: "p1" });
  });
});

/** Each refusal reason is logged with its outcome, names no person, and
 * writes one trail line that uses no e-mail and no "approve" wording. */
describe("single sign-on refusals in the sign-in log and the trail", () => {
  const reasons = [
    { account: "joiner", reason: "not-mapped" },
    { account: "disabled", reason: "disabled" },
    { account: "outsider", reason: "domain-not-allowed" },
    { account: "mapped", reason: "state-mismatch" },
  ] as const;

  it.each(reasons)("$reason is logged as refused, with no person",
    ({ account, reason }) => {
      const s = reduceSso(reduceSso(SSO_INITIAL,
        { type: "sso-start", origin: "setup", nonce: NONCE }),
      { type: "sso-result", account, origin: "setup",
        decision: { ok: false, reason }, on: "2026-12-01" });
      expect(s.sso.log).toEqual([{ seq: 1, on: "2026-12-01",
        origin: "setup", account, outcome: "refused", reason,
        personId: null }]);
    });

  it.each(reasons)("$reason writes one trail line, with no e-mail",
    ({ account, reason }) => {
      const lines: string[] = [];
      const make = (action: string, _area: string, _subject: unknown,
        summary: string) => { lines.push(`${action}|${summary}`);
        return {} as never; };
      ssoAudit({ type: "sso-result", account, origin: "setup",
        decision: { ok: false, reason }, on: "2026-12-01" } as never,
      make as never, "HR");
      expect(lines).toHaveLength(1);
      const line = lines[0] ?? "";
      expect(line).toMatch(/^sso\.sign-in-refused\|/);
      expect(line).not.toMatch(/@/);
      expect(line.toLowerCase()).not.toMatch(/approv/);
    });

  it("every action writes a trail line (none is silent)", () => {
    const acts: SsoAction[] = [{ type: "sso-setting", change: {} },
      { type: "sso-start", origin: "setup", nonce: NONCE },
      { type: "sso-pick", account: "mapped" },
      { type: "sso-cancel" }];
    for (const a of acts) {
      expect(ssoAudit(a, ((x: string) => ({ action: x })) as never,
        "HR")).not.toBeNull();
    }
  });
});
