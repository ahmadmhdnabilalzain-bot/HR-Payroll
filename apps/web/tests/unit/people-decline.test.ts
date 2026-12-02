// @vitest-environment node
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
} from "../../src/demo/state";

/**
 * The people, hiring and requests declines (walk fix 14): a decline is
 * recorded only with a valid reason, the reason is stored trimmed, undo
 * takes it back, and the audit line says a reason was given without
 * copying it.
 */

const d = buildDemoSource().at({});
const EMP = d.employees()[0]!.id;
const ROLE = d.requests.requestableRoles[0]!.id;
const ON = "2026-10-27";
const REASON = "  Not this year, budget is spent.  ";
const CLEAN = "Not this year, budget is spent.";
const REFUSED = ["", "ab", "   "];

const run = (s: DemoState, ...xs: Action[]): DemoState =>
  xs.reduce((x, y) => reduce(x, y), s);
const line = (a: Action, s: DemoState): string =>
  auditFor(a, s, d)?.summary ?? "";

describe("budget change decline (hiring)", () => {
  const decline = (note: string): Action => ({ type: "budget-decide",
    decision: { askId: "bask-001", verdict: "declined", note, by: "emp-001",
      role: "gm", on: ON } });
  const gm: DemoState = { ...INITIAL, role: "gm" };

  it("is refused without a valid reason", () => {
    for (const note of REFUSED) {
      expect(reduce(gm, decline(note))).toBe(gm);
    }
  });
  it("is stored with its reason trimmed, and undo takes it back", () => {
    const s = run(gm, decline(REASON));
    expect(s.budgetDecisions["bask-001"]?.note).toBe(CLEAN);
    const back = run(s, { type: "budget-undecide", askId: "bask-001" });
    expect(back.budgetDecisions["bask-001"]).toBeUndefined();
  });
  it("the audit line says a reason was given, not what it said", () => {
    const s = run(gm, decline(REASON));
    const text = line(decline(REASON), gm);
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain("budget is spent");
    expect(s.budgetDecisions["bask-001"]).toBeDefined();
  });
});

describe("requests decline (travel, profile, help desk)", () => {
  const decline = (note: string): Action => ({ type: "req-decline",
    id: "tv-001", step: { status: "declined", by: "emp-hr", role: "hr",
      on: ON, note } });

  it("is refused without a valid reason", () => {
    const s = { ...INITIAL, role: "hr" as const };
    for (const note of REFUSED) expect(reduce(s, decline(note))).toBe(s);
  });
  it("is stored with its reason trimmed, and undo clears it", () => {
    const s = run(INITIAL, decline(REASON));
    expect(s.reqSteps["tv-001"]?.note).toBe(CLEAN);
    const back = run(s, { type: "req-undo", id: "tv-001" });
    expect(back.reqSteps["tv-001"]).toBeUndefined();
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = line(decline(REASON), INITIAL);
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain("budget is spent");
  });
});

describe("access chain decline (signing an access request)", () => {
  const made = run(INITIAL, { type: "req-new", draft: { kind: "access",
    employeeId: EMP, raisedOn: ON, values: { role: ROLE }, by: "emp-hr",
    role: "hr" } });
  const id = made.reqMade[0]!.id;
  const decline = (note: string): Action => ({ type: "req-chain-step", id,
    step: { status: "declined", by: "emp-001", role: "gm", on: ON,
      note } });

  it("is refused without a valid reason", () => {
    for (const note of REFUSED) expect(reduce(made, decline(note))).toBe(made);
  });
  it("is stored on the request with its reason trimmed; undo takes it back",
    () => {
      const s = run(made, decline(REASON));
      expect(s.reqChain[id]?.at(-1)?.note).toBe(CLEAN);
      const back = run(s, { type: "req-chain-undo", id });
      expect(back.reqChain[id]).toBeUndefined();
    });
  it("a signature needs no reason", () => {
    const s = run(made, { type: "req-chain-step", id, step: { status:
      "signed", by: "emp-001", role: "gm", on: ON, note: "" } });
    expect(s.reqChain[id]).toHaveLength(1);
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = line(decline(REASON), made);
    expect(text).toMatch(/declined .*A reason was given\./);
    expect(text).not.toContain("budget is spent");
  });
});

describe("staff paper request decline (papers)", () => {
  const decline = (reason: string): Action => ({ type: "paper-decline",
    id: "rq-001", step: { status: "declined", by: "emp-hr", role: "hr",
      on: ON, reason } });

  it("is refused without a valid reason", () => {
    const s = { ...INITIAL, role: "hr" as const };
    for (const reason of REFUSED) expect(reduce(s, decline(reason))).toBe(s);
  });
  it("is stored with its reason trimmed, and undo clears it", () => {
    const s = run(INITIAL, decline(REASON));
    expect(s.steps["rq-001"]?.reason).toBe(CLEAN);
    const back = run(s, { type: "paper-undo", id: "rq-001" });
    expect(back.steps["rq-001"]).toBeUndefined();
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = line(decline(REASON), INITIAL);
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain("budget is spent");
  });
});

describe("appraisal outcome decline (proposal after an appraisal)", () => {
  const key = "cyc-1|emp-002";
  const decline = (reason: string): Action => ({ type: "appr-proposal-decline",
    rec: { key, decision: "declined", byId: "emp-hr", on: ON, reason } });

  it("is refused without a valid reason", () => {
    const s = { ...INITIAL, role: "hr" as const };
    for (const reason of REFUSED) expect(reduce(s, decline(reason))).toBe(s);
  });
  it("is stored with its reason trimmed, and undo clears it", () => {
    const s = run(INITIAL, decline(REASON));
    expect(s.apprProposals[key]?.reason).toBe(CLEAN);
    const back = run(s, { type: "appr-proposal-undo", key });
    expect(back.apprProposals[key]).toBeUndefined();
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = line(decline(REASON), INITIAL);
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain("budget is spent");
  });
});

describe("data subject request decline (privacy)", () => {
  const decline = (reason: string): Action => ({ type: "dsr-decide",
    id: "dsr-1", decision: { outcome: "declined", who: "HR", role: "hr",
      on: ON, reason } });

  it("is refused without a valid reason; an answer needs none", () => {
    const s = { ...INITIAL, role: "hr" as const };
    for (const reason of REFUSED) expect(reduce(s, decline(reason))).toBe(s);
    const answered = reduce(s, { type: "dsr-decide", id: "dsr-1",
      decision: { outcome: "answered", who: "HR", role: "hr", on: ON } });
    expect(answered.requestDecisions["dsr-1"]?.outcome).toBe("answered");
  });
  it("is stored with its reason trimmed, and undo clears it", () => {
    const s = run(INITIAL, decline(REASON));
    expect(s.requestDecisions["dsr-1"]?.reason).toBe(CLEAN);
    const back = run(s, { type: "dsr-undo", id: "dsr-1" });
    expect(back.requestDecisions["dsr-1"]).toBeUndefined();
  });
  it("the audit line says a reason was given, not what it said", () => {
    const text = line(decline(REASON), INITIAL);
    expect(text).toMatch(/A reason was given\./);
    expect(text).not.toContain("budget is spent");
  });
});
