import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { AREAS } from "../../src/exppolicy/areas";
import { breachExplanation, totalExplanation }
  from "../../src/exppolicy/explain";
import { exppolicyBreachesFor } from "../../src/exppolicy";
import { claimsOf, foundOf, rulesF } from "../../src/exppolicy/model";
import { groupClaims, monthsOf, sumOf } from "../../src/exppolicy/report";
import { policyOf, type PolicyRuleRow } from "../../src/exppolicy/state";
import { say, WORDS, type WordKey } from "../../src/exppolicy/words";
import { contractProblems } from "../../src/components/explain/types";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const claim0 = claimsOf(d, as("hr"))[0]!;
const rule = (o: Partial<PolicyRuleRow> = {}): PolicyRuleRow => ({
  category: claim0.category, grade: null, perItemMax: 1000,
  monthlyMax: null, receiptAbove: null, overLimit: "flag", ...o });
const on = (rules: PolicyRuleRow[]): DemoState => run(as("hr"),
  { type: "exp-policy-save", by: "x", on: TODAY, enabled: true, rules });

describe("the default changes no existing figure", () => {
  it("has no limits, no limit breach and leaves the claims as they are",
    () => {
      const s = as("hr");
      expect(policyOf(s)).toMatchObject({ enabled: true, version: 0,
        rules: [] });
      expect(foundOf(d, s).filter((f) => f.breach.code !==
        "DUPLICATE_SUSPECT")).toEqual([]);
      expect(claimsOf(d, s)).toEqual(claimsOf(d, as("gm")));
      expect(claimsOf(d, s).length).toBeGreaterThan(0);
    });
  it("a saved policy that is switched off finds nothing", () => {
    const s = run(as("hr"), { type: "exp-policy-save", by: "x", on: TODAY,
      enabled: false, rules: [rule()] });
    expect(foundOf(d, s)).toEqual([]);
  });
});

describe("the reducer", () => {
  it("saves versions, newest last, never editing in place", () => {
    const a = on([rule()]);
    const b = run(a, { type: "exp-policy-save", by: "y", on: TODAY,
      enabled: true, rules: [] });
    expect(b.expPolicy.map((v) => v.version)).toEqual([1, 2]);
    expect(a.expPolicy[0]!.rules).toHaveLength(1);
    expect(policyOf(b).rules).toHaveLength(0);
  });
  it("keeps the first exception decision", () => {
    const s = on([rule()]);
    const f = foundOf(d, s)[0]!;
    const x = run(s, { type: "exp-policy-exception", key: f.key,
      claimId: f.claim.id, decision: "signed-off", reason: " fine ",
      by: "a", on: TODAY, role: "hr" },
    { type: "exp-policy-exception", key: f.key, claimId: f.claim.id,
      decision: "returned", reason: "", by: "b", on: TODAY, role: "gm" });
    expect(x.expExceptions[f.key]).toMatchObject({ decision: "signed-off",
      reason: "fine", by: "a" });
  });
});

describe("the check over the demo's claims", () => {
  it("flags a claim over the item limit and names the code", () => {
    const f = foundOf(d, on([rule()]));
    const hit = f.find((x) => x.claim.id === claim0.id &&
      x.breach.code === "OVER_ITEM_LIMIT");
    expect(hit?.breach.working.limit).toBe(fils(1000n));
    expect(hit?.breach.working.over).toBe(fils(claim0.amount - 1000n));
    expect(exppolicyBreachesFor(on([rule()]), claim0.id, d).length)
      .toBeGreaterThan(0);
  });
  it("rulesF turns whole fils into engine fils", () => {
    expect(rulesF([rule()])[0]!.perItemMax).toBe(fils(1000n));
  });
  it("the explanation passes the contract and adds up", () => {
    const s = on([rule()]);
    const f = foundOf(d, s)[0]!;
    const e = breachExplanation(f, 1, (k, v) => say("en", k, v), "Word");
    expect(contractProblems(e)).toEqual([]);
    const ar = breachExplanation(f, 1, (k, v) => say("ar", k, v), "Word");
    expect(contractProblems(ar)).toEqual([]);
  });
});

describe("the reports", () => {
  const claims = claimsOf(d, as("hr"));
  const name = (_c: string, fb: string): string => fb;
  it("group by person, category and cost centre with whole-fils sums", () => {
    for (const by of ["person", "category", "centre"] as const) {
      const rows = groupClaims(claims, by, null, () => 0, name);
      expect(sumOf(rows)).toBe(fils(claims.reduce((n, c) =>
        n + c.amount, 0n)));
      const e = totalExplanation(rows, "T", "S", by,
        (k, v) => say("en", k, v));
      expect(contractProblems(e)).toEqual([]);
    }
  });
  it("a month filter keeps only that month", () => {
    const months = monthsOf(claims, TODAY);
    const rows = groupClaims(claims, "person", "1999-01", () => 0, name);
    expect(rows).toEqual([]);
    expect(months).toContain(TODAY.slice(0, 7));
  });
});

describe("audit lines", () => {
  it("one line each, with no reason, amount or limit", () => {
    const s = on([rule()]);
    const f = foundOf(d, s)[0]!;
    const a = auditFor({ type: "exp-policy-exception", key: f.key,
      claimId: f.claim.id, decision: "signed-off",
      reason: "SECRET WORDS", by: "x", on: TODAY, role: "hr" }, s, d);
    expect(a?.action).toBe("exppolicy.signed-off");
    expect(JSON.stringify(a)).not.toContain("SECRET");
    const r = auditFor({ type: "exp-policy-exception", key: f.key,
      claimId: f.claim.id, decision: "returned", reason: "", by: "x",
      on: TODAY, role: "hr" }, s, d);
    expect(r?.action).toBe("exppolicy.returned");
    const v = auditFor({ type: "exp-policy-save", by: "x", on: TODAY,
      enabled: true, rules: [rule()] }, as("hr"), d);
    expect(v?.action).toBe("exppolicy.saved");
    expect(JSON.stringify(v)).not.toMatch(/1000|AED/);
  });
});

describe("words and seats", () => {
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has English and Arabic for every key with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });
  it("is marked for review and never says approved", () => {
    const src = readFileSync(join(__dirname, "..", "..", "src",
      "exppolicy", "words.ts"), "utf8");
    expect(src).toMatch(/NEEDS NATIVE REVIEW/);
    expect(pairs.map(([, [en]]) => en).join("\n"))
      .not.toMatch(/approv|keka|compliant|certified/i);
  });
  it("keeps every pay page away from IT and the employee, except mine", () => {
    for (const a of AREAS) expect(a.noIt).toBe(true);
    const roles = (id: string) => AREAS.find((a) => a.id === id)!.roles;
    expect(roles("exppolicy.setup")).toEqual(["hr", "gm"]);
    expect(roles("exppolicy.reports")).toEqual(["hr", "gm"]);
    expect(roles("exppolicy.mine")).toEqual(["employee"]);
    expect(personFor(d, "employee")).toBeTruthy();
  });
});
