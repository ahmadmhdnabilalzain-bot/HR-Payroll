import { describe, expect, it } from "vitest";
import { sodFindings } from "../src/controls/findings";
import { CONTROLS_PACK } from "../src/rules/controls-pack";
import {
  assignmentVerdict, conflictsIn, holds, minReasonLength, newConflicts,
  sodRulesFromPack, type Holder, type SodRule,
} from "../src/controls/sod";

const rules = sodRulesFromPack(CONTROLS_PACK);
const who = (rights: string[], roleIds: string[] = []): Holder =>
  ({ rights: new Set(rights), roleIds });
const ids = (rs: SodRule[]) => rs.map((r) => r.id);

describe("sod matrix from the rule pack", () => {
  it("reads four rules with MubinFlow duty ids", () => {
    expect(ids(rules)).toEqual(["pay-run", "salary-pay", "access-pay",
      "file-approve"]);
    expect(rules[0]).toMatchObject({ left: "pay.prepare",
      right: "pay.approve", action: "BLOCK" });
  });
  it("marks every pack value as a convention", () => {
    for (const p of Object.values(CONTROLS_PACK.params)) {
      expect(p.status).toBe("convention");
    }
  });
  it("refuses an action that is neither warn nor block", () => {
    const bad = { ...CONTROLS_PACK, params: { ...CONTROLS_PACK.params } };
    expect(() => sodRulesFromPack(bad, { "sod.pay-run.action": "ALLOW" }))
      .toThrow(expect.objectContaining({ code: "INVALID_PARAM" }));
  });
});

describe("conflicts", () => {
  it("holds_direct_or_by_full_access", () => {
    expect(holds(new Set(["pay.view"]), "pay.view")).toBe(true);
    expect(holds(new Set(["pay.view"]), "pay.approve")).toBe(false);
    expect(holds(new Set(["*"]), "pay.approve")).toBe(true);
  });
  it("finds a rule only when both sides are held", () => {
    expect(ids(conflictsIn(who(["pay.prepare"]), rules))).toEqual([]);
    expect(ids(conflictsIn(who(["pay.prepare", "pay.approve"]), rules)))
      .toEqual(["pay-run"]);
  });
  it("full access conflicts with every rule", () => {
    expect(conflictsIn(who(["*"]), rules)).toHaveLength(4);
  });
  it("skips an inactive rule", () => {
    const off = rules.map((r) => ({ ...r, active: false }));
    expect(conflictsIn(who(["*"]), off)).toEqual([]);
  });
  it("lets an exempt role hold the pair", () => {
    const gm = who(["people.salary-view", "pay.approve"],
      ["general-manager"]);
    expect(conflictsIn(gm, rules)).toEqual([]);
    const other = who(["people.salary-view", "pay.approve"], ["hr"]);
    expect(ids(conflictsIn(other, rules))).toEqual(["salary-pay"]);
  });
  it("new_conflicts_are_only_those_added", () => {
    const before = who(["pay.prepare", "pay.approve"]);
    const after = who(["pay.prepare", "pay.approve", "pay.export-sif"]);
    expect(ids(newConflicts(before, after, rules)))
      .toEqual(["file-approve"]);
    expect(newConflicts(after, before, rules)).toEqual([]);
  });
});

describe("assignment verdict", () => {
  const warn = rules.filter((r) => r.action === "WARN").slice(0, 1);
  const block = rules.filter((r) => r.action === "BLOCK").slice(0, 1);
  const min = minReasonLength(CONTROLS_PACK);
  it("allows a change with no conflict", () => {
    expect(assignmentVerdict([], { reason: null, fullAccess: false,
      minReason: min })).toEqual({ ok: true, accepted: [] });
  });
  it("asks for a reason on a warn rule", () => {
    expect(assignmentVerdict(warn, { reason: "short", fullAccess: false,
      minReason: min })).toEqual({ ok: false, code: "SOD_REASON_NEEDED",
      ruleIds: ["salary-pay"] });
  });
  it("accepts a warn rule with a reason", () => {
    const v = assignmentVerdict(warn, { fullAccess: false, minReason: min,
      reason: "A second person reviews every payment" });
    expect(v.ok).toBe(true);
  });
  it("blocks a block rule unless the actor has full access", () => {
    const o = { reason: "A second person reviews every payment",
      minReason: min };
    expect(assignmentVerdict(block, { ...o, fullAccess: false }))
      .toEqual({ ok: false, code: "SOD_BLOCKED", ruleIds: ["pay-run"] });
    expect(assignmentVerdict(block, { ...o, fullAccess: true }).ok)
      .toBe(true);
  });
  it("still needs a reason from an administrator", () => {
    expect(assignmentVerdict(block, { reason: "  ", fullAccess: true,
      minReason: min })).toMatchObject({ code: "SOD_REASON_NEEDED" });
  });
});

describe("findings", () => {
  it("lists each person's conflicts in order", () => {
    const people = [
      { id: "a", rights: new Set(["pay.prepare", "pay.approve"]),
        roleIds: [] },
      { id: "b", rights: new Set(["pay.view"]), roleIds: [] },
      { id: "c", rights: new Set(["*"]), roleIds: ["general-manager"] },
    ];
    const f = sodFindings(people, rules);
    expect(f.filter((x) => x.personId === "a").map((x) => x.ruleId))
      .toEqual(["pay-run"]);
    expect(f.some((x) => x.personId === "b")).toBe(false);
    expect(f.filter((x) => x.personId === "c").map((x) => x.ruleId))
      .toEqual(["pay-run", "file-approve"]);
  });
});
