import { describe, expect, it } from "vitest";
import {
  decide, idpAccounts, nonceFor, parseDomains, type Directory,
} from "../../src/sso/flow";
import { reduceSso, SSO_INITIAL, type SsoAction } from "../../src/sso/state";

const STAFF = [
  { id: "emp-1", email: "amal.one@zarqan-demo.test" },
  { id: "emp-2", email: "omar.two@zarqan-demo.test" },
];
const DOMAINS = ["zarqan-demo.test"];
const { accounts, directory } = idpAccounts(STAFF);
const acc = (id: string) => accounts.find((a) => a.id === id)!;
const attempt = (id: string, returned = nonceFor(1),
  dir: Directory = directory) => ({ account: acc(id), returned,
  expected: nonceFor(1), domains: DOMAINS, directory: dir });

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
    expect(decide(attempt("mapped", "state-99"))).toEqual({ ok: false,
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
    const s = run({ type: "sso-start", origin: "sign-in" },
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
    const s = run({ type: "sso-start", origin: "setup" },
      { type: "sso-result", account: "mapped", origin: "setup",
        decision: { ok: true, personId: "emp-1" }, on: "2026-12-01" });
    expect(s.sso.log[0]).toMatchObject({ outcome: "allowed",
      personId: "emp-1", reason: null });
  });

  it("a second result for the same attempt is ignored", () => {
    const s = run({ type: "sso-start", origin: "setup" },
      { type: "sso-result", account: "mapped", origin: "setup",
        decision: { ok: true, personId: "emp-1" }, on: "d" },
      { type: "sso-result", account: "joiner", origin: "setup",
        decision: { ok: false, reason: "not-mapped" }, on: "d" });
    expect(s.sso.log).toHaveLength(1);
  });

  it("the test is a new state value each time it starts", () => {
    const a = run({ type: "sso-start", origin: "setup" });
    const b = reduceSso(a, { type: "sso-cancel" });
    const c = reduceSso(b, { type: "sso-start", origin: "sign-in" });
    expect(c.sso.flow?.nonce).not.toBe(a.sso.flow?.nonce);
    expect(c.sso.flow?.origin).toBe("sign-in");
  });
});
