import { describe, expect, it } from "vitest";
import {
  bulkCaps, bulkSelection, screenBulk, type BulkOutcome,
} from "../src/approvalflow/bulk";
import {
  delegatesFor, delegationProblem, delegatorsOf, isDelegationActive,
  type Delegation,
} from "../src/approvalflow/delegation";
import {
  chainProblem, escalationPath, nextRoleKey, readFallbackChain,
} from "../src/approvalflow/fallback";
import { AR, EN } from "../src/approvalflow/messages";
import { flowRules } from "../src/approvalflow/rules";
import {
  branchPositions, parseSubChainDefs, pendingSubSteps, readBranches,
  readSubChainDefs, subChainsComplete, subChainTarget,
  type ResolvedBranch,
} from "../src/approvalflow/subchains";
import { routeLevels } from "../src/approvalflow/routing";
import { bulkSummary, problemText } from "../src/approvalflow/words";
import { EngineError } from "../src/errors";
import { fils } from "../src/money";
import { APPROVALFLOW_PACKS } from "../src/rules/approvalflow-pack";

const aed = (n: number) => fils(BigInt(n) * 100n);
const R = flowRules("2026-11-30");
const code = (fn: () => unknown): string => {
  try { fn(); } catch (e) { return (e as EngineError).code; }
  return "none";
};

describe("rule pack", () => {
  it("is engineering convention, with a source on every value", () => {
    const params = APPROVALFLOW_PACKS[0]!.params;
    for (const p of Object.values(params)) {
      expect(p.status).toBe("convention");
      expect(p.source).not.toBeNull();
    }
    expect(R.maxDelegationDays).toBe(180);
    expect(R.neverBulk.has("payment-batch")).toBe(true);
    expect(R.neverBulk.has("expense-claim")).toBe(false);
  });
  it("takes an explicit override", () => {
    const r = flowRules("2026-11-30", undefined,
      { maxDelegationDays: 30 });
    expect(r.maxDelegationDays).toBe(30);
  });
});

describe("configurable fallback approver chain", () => {
  it("uses the built-in chain when the company has none", () => {
    expect(nextRoleKey(null, "line-manager", R)).toBe("hr");
    expect(nextRoleKey(null, "hr", R)).toBe("owner");
    expect(nextRoleKey(null, "owner", R)).toBeNull();
  });
  it("follows the company's chain where it names a role", () => {
    const chain = { hr: "cfo", cfo: "owner" };
    expect(nextRoleKey(chain, "hr", R)).toBe("cfo");
    expect(nextRoleKey(chain, "cfo", R)).toBe("owner");
    expect(nextRoleKey(chain, "user", R)).toBe("hr");
    expect(escalationPath(chain, "line-manager", R))
      .toEqual(["line-manager", "hr", "cfo", "owner"]);
  });
  it("lets a company stop the chain at a role with an empty entry", () => {
    expect(nextRoleKey({ hr: "" }, "hr", R)).toBeNull();
  });
  it("refuses a chain that loops or names a role that does not exist", () => {
    const roles = ["line-manager", "hr", "owner", "cfo"];
    expect(chainProblem({ hr: "cfo", cfo: "hr" }, roles, R)?.code)
      .toBe("FALLBACK_LOOP");
    expect(chainProblem({ hr: "treasurer" }, roles, R))
      .toEqual({ code: "FALLBACK_NO_TARGET",
        params: { role: "treasurer", from: "hr" } });
    expect(chainProblem({ hr: "hr" }, roles, R)?.code)
      .toBe("FALLBACK_LOOP");
    expect(chainProblem({ ghost: "hr" }, roles, R)?.code)
      .toBe("FALLBACK_NO_ROLE");
    expect(chainProblem({ hr: "cfo", cfo: "owner" }, roles, R)).toBeNull();
  });
  it("stops an escalation path that a stored loop would extend", () => {
    expect(escalationPath({ a: "b", b: "a" }, "a", R)).toEqual(["a", "b"]);
  });
  it("reads only text-to-text entries from what is stored", () => {
    expect(readFallbackChain({ a: "b", c: 3, d: null })).toEqual({ a: "b" });
    expect(readFallbackChain("nonsense")).toBeNull();
    expect(readFallbackChain(null)).toBeNull();
  });
});

describe("bulk sign-off selection", () => {
  it("removes repeats and blanks", () => {
    expect(bulkSelection(["a", "b", "a", " ", ""],
      { enabled: true, max: 50 })).toEqual(["a", "b"]);
  });
  it("refuses empty, over the limit, and a company with bulk off", () => {
    expect(code(() => bulkSelection([], { enabled: true, max: 50 })))
      .toBe("BULK_NONE");
    expect(code(() => bulkSelection(["a", "b", "c"],
      { enabled: true, max: 2 }))).toBe("BULK_TOO_MANY");
    expect(code(() => bulkSelection(["a"], { enabled: false, max: 50 })))
      .toBe("BULK_OFF");
  });
});

describe("bulk limits: amounts from stored requests, never-bulk types", () => {
  const caps = { maxItem: aed(50_000), maxTotal: aed(500_000) };
  const item = (id: string, amount: number, subjectType = "expense-claim") =>
    ({ id, ref: id.toUpperCase(), subjectType, amount: aed(amount) });

  it("refuses by name an item over the per-item limit", () => {
    const { allowed, refused } = screenBulk(
      [item("a", 80_000), item("b", 10_000)], caps, R);
    expect(allowed.map((i) => i.id)).toEqual(["b"]);
    expect(refused).toEqual([{ id: "a", ref: "A", outcome: "REFUSED",
      reason: { code: "BULK_OVER_ITEM", params: {
        amount: "AED 80,000.00", limit: "AED 50,000.00" } } }]);
    expect(problemText("en", refused[0]!.reason!)).toBe(
      "AED 80,000.00 is above your bulk limit of AED 50,000.00: " +
      "sign it off alone.");
  });
  it("never signs off payments, closes or rule changes in bulk", () => {
    for (const t of ["payment-batch", "period-close", "rule-change",
      "gl-release", "supplier-change", "tax-decision"]) {
      expect(R.neverBulk.has(t)).toBe(true);
    }
    const { allowed, refused } = screenBulk(
      [item("p", 1, "payment-batch")], caps, R);
    expect(allowed).toEqual([]);
    expect(refused[0]?.reason?.code).toBe("BULK_NEVER");
  });
  it("refuses the whole run over the total limit, to the fils", () => {
    const small = { maxItem: aed(50_000), maxTotal: aed(60_000) };
    expect(code(() => screenBulk(
      [item("a", 40_000), item("b", 40_000)], small, R)))
      .toBe("BULK_OVER_TOTAL");
    const edge = [{ ...item("a", 30_000) }, { ...item("b", 30_000) }];
    expect(screenBulk(edge, small, R).allowed).toHaveLength(2);
    edge[1]!.amount = fils(3_000_001n);
    expect(code(() => screenBulk(edge, small, R))).toBe("BULK_OVER_TOTAL");
  });
  it("takes a role's own caps over the company's", () => {
    const own = { maxItem: aed(200_000), maxTotal: aed(1_000_000) };
    expect(bulkCaps(caps, { owner: own }, "owner")).toEqual(own);
    expect(bulkCaps(caps, { owner: own }, "hr")).toEqual(caps);
    expect(bulkCaps(caps, null, "x")).toEqual(caps);
  });
});

describe("bulk sign-off summary", () => {
  const outcomes: BulkOutcome[] = [
    { id: "1", ref: "PO-1", outcome: "APPROVED" },
    { id: "2", ref: "PO-2", outcome: "APPROVED" },
    { id: "3", ref: "JV-9", outcome: "REFUSED",
      reason: { code: "BULK_NEVER", params: {} } }];
  it("counts each outcome and names what was refused", () => {
    expect(bulkSummary(outcomes)).toBe(
      "Signed off 2 of 3. Not signed off: JV-9 (This kind of document " +
      "moves money or a control: sign it off alone.)");
  });
  it("says plainly when everything went through", () => {
    expect(bulkSummary(outcomes.slice(0, 2))).toBe("Signed off 2 of 2.");
    expect(bulkSummary(outcomes.slice(0, 2), "ar")).toContain("2");
  });
});

describe("delegation", () => {
  const d: Delegation = { fromUserId: "fm1", toUserId: "me",
    startsOn: "2026-12-01", endsOn: "2026-12-10", docTypes: [],
    revokedAt: null };
  it("is in force on the calendar days from start to end inclusive", () => {
    expect(isDelegationActive(d, "2026-11-30")).toBe(false);
    expect(isDelegationActive(d, "2026-12-01")).toBe(true);
    expect(isDelegationActive(d, "2026-12-10")).toBe(true);
    expect(isDelegationActive(d, "2026-12-11")).toBe(false);
    expect(isDelegationActive({ ...d, revokedAt: "2026-12-02T00:00:00.000Z" },
      "2026-12-05")).toBe(false);
  });
  it("finds who a person covers, by subject type, empty meaning all", () => {
    expect(delegatorsOf([d], "me", "bill", "2026-12-05")).toEqual(["fm1"]);
    const only = { ...d, docTypes: ["journal"] };
    expect(delegatorsOf([only], "me", "bill", "2026-12-05")).toEqual([]);
    expect(delegatorsOf([only], "me", "journal", "2026-12-05"))
      .toEqual(["fm1"]);
    expect(delegatorsOf([d], "other", "bill", "2026-12-05")).toEqual([]);
  });
  it("finds who may act for the approvers of a step", () => {
    expect(delegatesFor([d], ["fm1", "x"], "bill", "2026-12-05"))
      .toEqual(["me"]);
    expect(delegatesFor([d], ["me", "fm1"], "bill", "2026-12-05"))
      .toEqual([]);
    expect(delegatesFor([d], ["fm1"], "bill", "2026-12-20")).toEqual([]);
  });
  it("refuses cover for oneself, backwards, in the past, or too long", () => {
    const base = { fromUserId: "a", toUserId: "b", startsOn: "2026-12-01",
      endsOn: "2026-12-10" };
    const today = "2026-11-30";
    expect(delegationProblem(base, today, R)).toBeNull();
    expect(delegationProblem({ ...base, toUserId: "a" }, today, R)?.code)
      .toBe("DELEGATE_SELF");
    expect(delegationProblem({ ...base, endsOn: "2026-11-01" }, today, R)
      ?.code).toBe("DELEGATE_DATES");
    expect(delegationProblem({ ...base, startsOn: "2026-10-01",
      endsOn: "2026-11-15" }, today, R)?.code).toBe("DELEGATE_PAST");
    expect(delegationProblem({ ...base, endsOn: "2027-05-29" }, today, R))
      .toBeNull();
    expect(delegationProblem({ ...base, endsOn: "2027-05-30" }, today, R))
      .toEqual({ code: "DELEGATE_TOO_LONG", params: { max: "180" } });
  });
});

const FINANCE = { name: "Finance", steps: [
  { name: "Officer", roleId: "fin-officer" },
  { name: "Manager", roleId: "fin-manager" }] };
const PROJECTS = { name: "Projects", steps: [
  { name: "Head", userIds: ["head1"] }] };

describe("parallel sub-chains", () => {
  const defs = parseSubChainDefs([FINANCE, PROJECTS]);
  it("reads valid definitions and refuses incomplete ones", () => {
    expect(defs).toHaveLength(2);
    expect(defs[0]?.steps[0]).toMatchObject({ approverType: "FIXED",
      managerDepth: 1, roleId: "fin-officer" });
    expect(code(() => parseSubChainDefs([FINANCE]))).toBe("SUB_BRANCHES_MIN");
    expect(code(() => parseSubChainDefs(
      [FINANCE, { name: "X", steps: [] }]))).toBe("SUB_BRANCH_EMPTY");
    expect(code(() => parseSubChainDefs([FINANCE,
      { name: "X", steps: [{ name: "S" }] }]))).toBe("SUB_STEP_APPROVER");
    expect(code(() => parseSubChainDefs([FINANCE,
      { name: "X", steps: [{ name: "S", roleId: "r", userIds: ["u"] }] }])))
      .toBe("SUB_STEP_APPROVER");
    expect(code(() => parseSubChainDefs(Array.from({ length: 7 },
      () => PROJECTS)))).toBe("SUB_BRANCHES_MAX");
    expect(readSubChainDefs("junk")).toEqual([]);
  });
  const branches: ResolvedBranch[] = [
    { name: "Finance", steps: [
      { name: "Officer", roleId: "fin-officer", userIds: [] },
      { name: "Manager", roleId: "fin-manager", userIds: [] }] },
    { name: "Projects", steps: [
      { name: "Head", roleId: null, userIds: ["head1"] }] }];
  const dec = (branchNo: number, branchSeq: number) =>
    ({ branchNo, branchSeq, approved: true });

  it("moves each branch along its own steps at the same time", () => {
    expect(branchPositions(branches, [])).toEqual([0, 0]);
    expect(branchPositions(branches, [dec(0, 0)])).toEqual([1, 0]);
    expect(pendingSubSteps(branches, [dec(0, 0)]).map((p) => p.step.name))
      .toEqual(["Manager", "Head"]);
    expect(subChainTarget(branches, [dec(0, 0)])).toEqual({ roleId: null,
      userIds: ["head1"], branchRoleIds: ["fin-manager"] });
  });
  it("is complete only when every branch has signed its last step", () => {
    expect(subChainsComplete(branches, [dec(0, 0), dec(0, 1)])).toBe(false);
    expect(subChainsComplete(branches,
      [dec(0, 0), dec(0, 1), dec(1, 0)])).toBe(true);
    expect(subChainsComplete(branches, [{ ...dec(1, 0), approved: false }]))
      .toBe(false);
  });
  it("counts a step passed over by escalation as done", () => {
    const skipped = structuredClone(branches);
    skipped[0]!.steps[0]!.escalated = "SKIPPED";
    expect(branchPositions(skipped, [])).toEqual([1, 0]);
  });
  it("reads stored branches without throwing", () => {
    expect(readBranches(null)).toBeNull();
    expect(readBranches([{ name: "x", steps: [] }])).toBeNull();
    expect(readBranches(branches)).toHaveLength(2);
  });
  it("routes manager and limit steps inside a branch", () => {
    const line = { managerOf: new Map([["req", "m1"], ["m1", "m2"]]),
      eligible: new Set(["req", "m1", "m2"]) };
    const [l] = routeLevels([{ levelNo: 1, name: "Split", roleId: null,
      userIds: [], mode: "ANY", approverType: "SUB_CHAINS",
      subChains: [
        { name: "Line", steps: [{ name: "Manager",
          approverType: "LINE_MANAGER", managerDepth: 1 }] },
        { name: "Cap", steps: [{ name: "Limit",
          approverType: "MANAGER_LIMIT", escalateRoleId: "hr" }] }] }],
    { line, requesterId: "req", excluded: ["req"], fallbackRoleId: "hr",
      amount: aed(10), limitOf: (u) => u === "m2" ? aed(100) : null });
    const [a, b] = l!.subChains!;
    expect(a!.steps[0]!.userIds).toEqual(["m1"]);
    expect(b!.steps.map((s) => s.userIds[0])).toEqual(["m1", "m2"]);
    expect(b!.steps[0]!.escalateRoleId).toBe("hr");
  });
});

describe("messages", () => {
  const holes = (text: string) =>
    [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
  it("have the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const key of Object.keys(EN)) {
      expect(holes(AR[key]!), key).toBe(holes(EN[key]!));
    }
  });
  it("never use the word approve in the English wording either", () => {
    for (const text of Object.values(EN)) {
      expect(text.toLowerCase()).not.toContain("approv");
    }
  });
  it("answer every problem code the engine raises", () => {
    for (const c of ["CONSECUTIVE_LEVEL", "DELEGATE_TOO_LONG",
      "FALLBACK_LOOP", "BULK_OVER_TOTAL", "EXPR_TOO_DEEP"]) {
      expect(EN[`problem.${c}`]).toBeDefined();
    }
  });
});
