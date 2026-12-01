import { describe, expect, it } from "vitest";
import {
  decide, demoToken, freshNonce, idpAccounts, newSsoNonce, parseDomains,
  type Directory, type SsoAttempt,
} from "../../src/sso/flow";
import { reduceSso, SSO_INITIAL, type SsoAction } from "../../src/sso/state";

/** Fixed state values for the tests (16 bytes, hex). */
const NONCE = freshNonce(new Uint8Array(16).fill(0xab));
const OTHER = freshNonce(new Uint8Array(16).fill(0x01));
const ISSUER = "https://login.zarqan-demo.example";
const APP = "mubinflow-demo-web";

const STAFF = [
  { id: "emp-1", email: "amal.one@zarqan-demo.test" },
  { id: "emp-2", email: "omar.two@zarqan-demo.test" },
];
const DOMAINS = ["zarqan-demo.test"];
const { accounts, directory } = idpAccounts(STAFF);
const acc = (id: string) => accounts.find((a) => a.id === id)!;
const attempt = (id: string, returned = NONCE,
  dir: Directory = directory): SsoAttempt => ({ account: acc(id), returned,
  expected: NONCE, token: demoToken(acc(id), ISSUER, APP), issuer: ISSUER,
  claim: "email", audience: APP, domains: DOMAINS, directory: dir });

describe("demo single sign-on: the decision on the return step", () => {
  it("a mapped and active person is allowed, and only then", () => {
    expect(decide(attempt("mapped"))).toEqual({ ok: true,
      personId: "emp-1" });
  });

  it("an account not in the directory is refused: not mapped", () => {
    expect(decide(attempt("joiner"))).toEqual({ ok: false,
      reason: "not-mapped" });
  });

  it("a mapped but disabled person is refused: disabled", () => {
    expect(decide(attempt("disabled"))).toEqual({ ok: false,
      reason: "disabled" });
  });

  it("a domain that is not allowed is refused, whoever it is", () => {
    expect(decide(attempt("outsider"))).toEqual({ ok: false,
      reason: "domain-not-allowed" });
    const dir = { ...directory, "contractor@other-firm.example":
      { personId: "emp-1", active: true } };
    expect(decide(attempt("outsider", undefined, dir))).toEqual({
      ok: false, reason: "domain-not-allowed" });
  });

  it("a wrong or missing state is refused, even for a mapped person", () => {
    expect(decide(attempt("mapped", OTHER))).toEqual({ ok: false,
      reason: "state-mismatch" });
    expect(decide({ ...attempt("mapped"), expected: "" })).toEqual({
      ok: false, reason: "state-mismatch" });
  });

  it("the account fixtures are fictional and the staff are mapped", () => {
    expect(acc("mapped").email).toBe("amal.one@zarqan-demo.test");
    expect(acc("outsider").email.endsWith("example")).toBe(true);
    expect(directory["amal.one@zarqan-demo.test"]).toEqual({
      personId: "emp-1", active: true });
    expect(directory["omar.two@zarqan-demo.test"]?.active).toBe(false);
  });

  it("domains are cleaned: trimmed, lower-case, unique", () => {
    expect(parseDomains(" A.test, a.test ,,B.example ")).toEqual(
      ["a.test", "b.example"]);
  });
});

describe("demo single sign-on: state and the sign-in log", () => {
  const run = (...actions: SsoAction[]) =>
    actions.reduce((s, a) => reduceSso(s, a), SSO_INITIAL);

  it("is off by default, with no break-glass account and no log", () => {
    expect(SSO_INITIAL.sso.setting.on).toBe(false);
    expect(SSO_INITIAL.sso.setting.require).toBe(false);
    expect(SSO_INITIAL.sso.log).toEqual([]);
  });

  it("required sign-in cannot be set without a break-glass account", () => {
    const s = run({ type: "sso-setting", change: { require: true } });
    expect(s.sso.setting.require).toBe(false);
    const t = run({ type: "sso-setting", change: { breakGlassId: "hr-1",
      require: true } });
    expect(t.sso.setting.require).toBe(true);
    const u = reduceSso(t, { type: "sso-setting",
      change: { breakGlassId: null } });
    expect(u.sso.setting.require).toBe(false);
  });

  it("every attempt is logged, and a refusal names no person", () => {
    const s = run({ type: "sso-start", origin: "sign-in", nonce: NONCE },
      { type: "sso-pick", account: "joiner" },
      { type: "sso-result", account: "joiner", origin: "sign-in",
        decision: { ok: false, reason: "not-mapped" }, on: "2026-12-01" });
    expect(s.sso.log).toEqual([{ seq: 1, on: "2026-12-01",
      origin: "sign-in", account: "joiner", outcome: "refused",
      reason: "not-mapped", personId: null }]);
    expect(s.sso.flow?.result).toEqual({ ok: false,
      reason: "not-mapped" });
  });

  it("an allowed attempt is logged with the person", () => {
    const s = run({ type: "sso-start", origin: "setup", nonce: NONCE },
      { type: "sso-result", account: "mapped", origin: "setup",
        decision: { ok: true, personId: "emp-1" }, on: "2026-12-01" });
    expect(s.sso.log[0]).toMatchObject({ outcome: "allowed",
      personId: "emp-1", reason: null });
  });

  it("a second result for the same attempt is ignored", () => {
    const s = run({ type: "sso-start", origin: "setup", nonce: NONCE },
      { type: "sso-result", account: "mapped", origin: "setup",
        decision: { ok: true, personId: "emp-1" }, on: "d" },
      { type: "sso-result", account: "joiner", origin: "setup",
        decision: { ok: false, reason: "not-mapped" }, on: "d" });
    expect(s.sso.log).toHaveLength(1);
  });

  it("the test stores the state value it is given when it starts", () => {
    const a = run({ type: "sso-start", origin: "setup", nonce: NONCE });
    expect(a.sso.flow?.nonce).toBe(NONCE);
    const b = reduceSso(a, { type: "sso-cancel" });
    const c = reduceSso(b, { type: "sso-start", origin: "sign-in",
      nonce: OTHER });
    expect(c.sso.flow?.nonce).toBe(OTHER);
    expect(c.sso.flow?.origin).toBe("sign-in");
  });

  it("the stored state value is cleared once the result is recorded", () => {
    const s = run({ type: "sso-start", origin: "sign-in", nonce: NONCE },
      { type: "sso-pick", account: "mapped" },
      { type: "sso-result", account: "mapped", origin: "sign-in",
        decision: { ok: true, personId: "emp-1" }, on: "d" });
    expect(s.sso.flow?.nonce).toBe("");
  });
});

describe("single sign-on: the issuer, the audience and the claim", () => {
  const ISSUER_OK = "https://login.zarqan-demo.example";

  it("refuses a token from an issuer other than the configured one", () => {
    const a = attempt("mapped");
    expect(decide({ ...a, issuer: "https://login.other.example" }))
      .toEqual({ ok: false, reason: "issuer-mismatch" });
    expect(decide({ ...a, token: { ...a.token,
      issuer: "https://evil.example" } }))
      .toEqual({ ok: false, reason: "issuer-mismatch" });
  });

  it("refuses a token meant for another app (the audience)", () => {
    const a = attempt("mapped");
    expect(decide({ ...a, token: { ...a.token, audience: "other-app" } }))
      .toEqual({ ok: false, reason: "audience-mismatch" });
  });

  it("refuses when the configured claim names someone else", () => {
    const a = attempt("mapped");
    expect(decide({ ...a, token: { ...a.token,
      claims: { email: "omar.two@zarqan-demo.test",
        upn: a.token.claims.upn } } }))
      .toEqual({ ok: false, reason: "claim-mismatch" });
  });

  it("refuses when the configured claim is missing", () => {
    const a = attempt("mapped");
    expect(decide({ ...a, token: { ...a.token,
      claims: { email: "", upn: a.token.claims.upn } } }))
      .toEqual({ ok: false, reason: "claim-mismatch" });
  });

  it("reads the configured claim, not the other one", () => {
    const a = attempt("mapped");
    const upnOnly = { ...a, claim: "upn" as const, token: { ...a.token,
      claims: { email: "omar.two@zarqan-demo.test",
        upn: "amal.one@zarqan-demo.test" } } };
    expect(decide(upnOnly)).toEqual({ ok: true, personId: "emp-1" });
  });

  it("the issuer the company set is the one checked", () => {
    expect(decide({ ...attempt("mapped"), issuer: ISSUER_OK }))
      .toEqual({ ok: true, personId: "emp-1" });
  });
});

describe("single sign-on: the state value is random and used once", () => {
  it("a different returned value is refused, even for a mapped person", () => {
    expect(decide(attempt("mapped", freshNonce(new Uint8Array(16)))))
      .toEqual({ ok: false, reason: "state-mismatch" });
  });

  it("a replayed value is refused once the stored one has been used", () => {
    const s = [{ type: "sso-start", origin: "sign-in", nonce: NONCE },
      { type: "sso-pick", account: "mapped" },
      { type: "sso-result", account: "mapped", origin: "sign-in",
        decision: { ok: true, personId: "emp-1" }, on: "d" }]
      .reduce((st, a) => reduceSso(st, a as SsoAction), SSO_INITIAL);
    const used = s.sso.flow?.nonce ?? "";
    expect(decide(attempt("mapped", NONCE, directory)))
      .toMatchObject({ ok: true });
    expect(decide({ ...attempt("mapped"), expected: used }))
      .toEqual({ ok: false, reason: "state-mismatch" });
  });

  it("a new test gets a new random value from the secure source", () => {
    const a = newSsoNonce();
    const b = newSsoNonce();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(b).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(b);
  });

  it("freshNonce turns 16 bytes into 32 hex characters, and no others", () => {
    expect(freshNonce(new Uint8Array(16).fill(0x0f)))
      .toBe("0f".repeat(16));
    expect(() => freshNonce(new Uint8Array(8))).toThrow("SSO_NONCE_LENGTH");
  });
});
