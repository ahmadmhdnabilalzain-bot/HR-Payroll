import { describe, expect, it } from "vitest";
import {
  conditionMiss,
  daysBetween,
  groupCount,
  notifyFor,
  progress,
  resolve,
  routeOf,
} from "../../src/workflow/engine";
import { checkSteps, ruleLines, skipText } from "../../src/workflow/describe";
import { addStep, moveStep, removeStep } from "../../src/workflow/draft";
import type {
  ChainDef,
  Directory,
  StepDef,
  WfRequest,
} from "../../src/workflow/types";
import { sayIn } from "../../src/workflow/words";

/**
 * The workflow engine (LEDGER 24cv, gap 18), pure: conditions on the
 * amount and the department, parallel groups where every step signs
 * off, skipped steps with their reasons, escalation by days and the
 * list of people told.
 */
const HOLDERS: Record<string, string> = { "line-manager": "mgr",
  hr: "hr1", gm: "gm1", deputy: "dep" };
const dir: Directory = {
  holder: (role) => HOLDERS[role] ?? null,
  name: (id) => `Name ${id}`,
};
const req = (o: Partial<WfRequest> = {}): WfRequest => ({ type: "expense",
  subjectId: "emp", amount: 200_000, departmentId: "ops", ...o });
const step = (id: string, o: Partial<StepDef> = {}): StepDef => ({ id,
  who: { kind: "role", id: "line-manager" }, condition: null,
  together: false, escalate: null, notify: [], ...o });
const chain = (steps: StepDef[]): ChainDef => ({ type: "expense", steps,
  on: true, version: 1 });
const ON = "2026-10-27";

describe("conditions", () => {
  it("amount at least: applies at the limit and above", () => {
    const c = { kind: "amount", op: ">=", fils: 100_000 } as const;
    expect(conditionMiss(c, req({ amount: 100_000 }))).toBeNull();
    expect(conditionMiss(c, req({ amount: 99_999 }))).toEqual({
      code: "amount-below", limit: 100_000, amount: 99_999 });
  });

  it("amount below: applies only under the limit", () => {
    const c = { kind: "amount", op: "<", fils: 100_000 } as const;
    expect(conditionMiss(c, req({ amount: 99_999 }))).toBeNull();
    expect(conditionMiss(c, req({ amount: 100_000 }))?.code)
      .toBe("amount-not-below");
  });

  it("a request with no amount skips an amount step", () => {
    const c = { kind: "amount", op: ">=", fils: 1 } as const;
    expect(conditionMiss(c, req({ amount: null }))).toEqual({
      code: "no-amount" });
  });

  it("department: applies only to that department", () => {
    const c = { kind: "department", departmentId: "fin" } as const;
    expect(conditionMiss(c, req({ departmentId: "fin" }))).toBeNull();
    expect(conditionMiss(c, req())).toEqual({ code: "department",
      want: "fin", have: "ops" });
  });
});

describe("resolve", () => {
  const def = chain([
    step("a"),
    step("b", { who: { kind: "role", id: "hr" },
      condition: { kind: "amount", op: ">=", fils: 100_000 } }),
    step("c", { who: { kind: "role", id: "gm" },
      condition: { kind: "amount", op: ">=", fils: 500_000 } }),
  ]);

  it("orders the steps and skips one whose condition fails", () => {
    const r = resolve(def, req(), ON, dir);
    expect(r.groups.map((g) => g.map((s) => s.personId)))
      .toEqual([["mgr"], ["hr1"]]);
    const gm = r.route.steps[2]!;
    expect(gm.skipped).toEqual({ code: "amount-below", limit: 500_000,
      amount: 200_000 });
    expect([gm.order, gm.group]).toEqual([0, 0]);
  });

  it("a large amount brings the conditional steps in", () => {
    const r = resolve(def, req({ amount: 600_000 }), ON, dir);
    expect(r.groups.flat().map((s) => s.personId))
      .toEqual(["mgr", "hr1", "gm1"]);
  });

  it("puts a step that runs together into the group above", () => {
    const r = routeOf(chain([step("a"), step("b", {
      who: { kind: "role", id: "hr" } }), step("c", {
      who: { kind: "role", id: "gm" }, together: true })]), req(), dir);
    expect(r.steps.map((s) => [s.group, s.order]))
      .toEqual([[1, 1], [2, 2], [2, 3]]);
    expect(groupCount(r)).toBe(2);
  });

  it("a together step under a skipped one joins the nearest group", () => {
    const r = routeOf(chain([step("a"), step("b", {
      who: { kind: "role", id: "hr" }, condition: { kind: "department",
        departmentId: "fin" } }), step("c", {
      who: { kind: "role", id: "gm" }, together: true })]), req(), dir);
    expect(r.steps.map((s) => s.group)).toEqual([1, 0, 1]);
  });

  it("never lets the requester sign, and says nobody holds a role", () => {
    const r = routeOf(chain([step("a", { who: { kind: "person",
      id: "emp" } }), step("b", { who: { kind: "role", id: "it" } }),
    step("c")]), req(), dir);
    expect(r.steps.map((s) => s.skipped?.code ?? null))
      .toEqual(["self", "nobody", null]);
    expect(r.warnings[0]).toMatch(/Step 2: nobody holds/);
  });

  it("an empty or fully skipped route warns that nobody signs", () => {
    expect(routeOf(chain([]), req(), dir).warnings)
      .toContain("Nobody is left to sign this request.");
  });
});

describe("progress", () => {
  const def = chain([step("a"), step("b", {
    who: { kind: "role", id: "hr" } }), step("c", {
    who: { kind: "role", id: "gm" }, together: true })]);
  const route = routeOf(def, req(), dir);

  it("waits for the first group, then both steps of the parallel one", () => {
    let p = progress(route, [], ON, ON);
    expect(p.waiting.map((s) => s.personId)).toEqual(["mgr"]);
    p = progress(route, [{ order: 1, on: ON }], ON, ON);
    expect(p.waiting.map((s) => s.personId)).toEqual(["hr1", "gm1"]);
    p = progress(route, [{ order: 1, on: ON }, { order: 3, on: ON }], ON,
      ON);
    expect([p.done, p.waiting.map((s) => s.personId)])
      .toEqual([false, ["hr1"]]);
    p = progress(route, [1, 2, 3].map((order) => ({ order, on: ON })), ON,
      ON);
    expect([p.done, p.group]).toEqual([true, null]);
  });

  it("counts escalation days from when the group started", () => {
    const esc = routeOf(chain([step("a"), step("b", {
      who: { kind: "role", id: "hr" },
      escalate: { days: 3, to: { kind: "role", id: "gm" } } })]), req(), dir);
    const signed = [{ order: 1, on: "2026-10-20" }];
    expect(progress(esc, signed, "2026-10-18", "2026-10-22").escalations)
      .toEqual([]);
    expect(progress(esc, signed, "2026-10-18", "2026-10-23").escalations)
      .toEqual([{ key: "b", order: 2, days: 3, waited: 3, toId: "gm1",
        toName: "Name gm1" }]);
    const fresh = resolve(chain([step("a", { escalate: { days: 2,
      to: { kind: "person", id: "boss" } } })]), req(), "2026-10-27", dir,
    "2026-10-24");
    expect(fresh.due.map((e) => e.toId)).toEqual(["boss"]);
  });

  it("days between two ISO days", () => {
    expect(daysBetween("2026-10-27", "2026-11-03")).toBe(7);
    expect(daysBetween("2026-11-03", "2026-10-27")).toBe(0);
  });
});

describe("notify", () => {
  it("names who is told, once each, never the requester", () => {
    const r = routeOf(chain([step("a", { notify: [
      { kind: "role", id: "hr" }, { kind: "person", id: "hr1" },
      { kind: "person", id: "emp" }, { kind: "role", id: "it" }] })]),
    req(), dir);
    expect(notifyFor(r, 1)).toEqual(["hr1"]);
    expect(notifyFor(r, 2)).toEqual([]);
  });
});

describe("words, checks and the draft", () => {
  const t = { say: sayIn("en"), money: (f: number) =>
    `AED ${(f / 100).toFixed(2)}`, person: (id: string) => `P ${id}`,
  department: (id: string) => `D ${id}` };

  it("says the rule step by step", () => {
    const lines = ruleLines([step("a"), step("b", {
      who: { kind: "role", id: "gm" }, together: true,
      condition: { kind: "amount", op: ">=", fils: 100_000 },
      escalate: { days: 2, to: { kind: "person", id: "x" } },
      notify: [{ kind: "role", id: "hr" }] })], t);
    expect(lines).toEqual(["1. Line manager signs off first.",
      "2. General manager signs off at the same time as the step above; " +
      "only when the amount is at least AED 1000.00; after 2 days " +
      "waiting it goes to P x; HR manager told when signed off."]);
    expect(skipText({ code: "department", want: "fin", have: "ops" }, t))
      .toBe("the request comes from D ops, the step is for D fin");
  });

  it("checks a route before it is saved", () => {
    expect(checkSteps([])?.key).toBe("err.none");
    expect(checkSteps([step("a", { who: { kind: "role", id: "" } })]))
      .toEqual({ key: "err.who", n: 1 });
    expect(checkSteps([step("a"), step("b", { condition: { kind: "amount",
      op: ">=", fils: 0 } })])).toEqual({ key: "err.amount", n: 2 });
    expect(checkSteps([step("a", { escalate: { days: 0,
      to: { kind: "role", id: "hr" } } })])?.key).toBe("err.days");
    expect(checkSteps([step("a", { escalate: { days: 3,
      to: { kind: "role", id: "" } } })])?.key).toBe("err.escTo");
    expect(checkSteps([step("a")])).toBeNull();
  });

  it("adds, moves and removes steps with buttons", () => {
    const two = addStep(addStep([]));
    expect(two.map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(moveStep(two, 1, -1).map((s) => s.id)).toEqual(["s2", "s1"]);
    expect(moveStep(two, 0, -1).map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(removeStep(two, 0).map((s) => s.id)).toEqual(["s2"]);
    expect(addStep(removeStep(two, 0)).map((s) => s.id))
      .toEqual(["s2", "s3"]);
  });
});
