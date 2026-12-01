import { afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor } from "../../src/nav/registry";
import { resetTalent } from "../../src/talentx/switch/mirror";
import type { Payload, Stamp } from "../../src/talentx/devplan/model";
import { devView } from "../../src/talentx/devplan/state";
import { AREAS } from "../../src/talentx/devplan/areas";
import { sayIn, W } from "../../src/talentx/devplan/words";

const d = buildDemoSource().at({});
const on = (): DemoState => reduce(INITIAL, { type: "talent-switch",
  feature: "devplan", on: true, by: "emp-028", role: "hr",
  at: d.people.asOf } as Action);
const stamp = (by: string, role: Role): Stamp => ({ by, role,
  on: d.people.asOf });
const run = (s: DemoState, p: Payload, by = "emp-028", role: Role = "hr",
  approverId: string | null = null): DemoState =>
  reduce(s, { type: "devp-do", p, stamp: stamp(by, role), approverId } as
    Action);

afterEach(() => resetTalent());

describe("development plan reducer", () => {
  it("is off by default: no plans, and steps are refused", () => {
    expect(devView(INITIAL).plans).toHaveLength(0);
    const s = run(INITIAL, { kind: "open", personId: "emp-020" });
    expect(s).toBe(INITIAL);
  });
  it("is on with the seed once HR switches it on", () => {
    const s = on();
    expect(s.talentOn.devplan).toBe(true);
    expect(devView(s).plans.map((p) => p.personId).sort()).toEqual(
      ["emp-012", "emp-017", "emp-018", "emp-019"]);
  });
  it("does, refuses and undoes a step", () => {
    const s0 = on();
    const s1 = run(s0, { kind: "open", personId: "emp-020" });
    expect(s1).not.toBe(s0);
    expect(devView(s1).plans).toHaveLength(5);
    expect(run(s1, { kind: "open", personId: "emp-020" })).toBe(s1);
    const id = s1.devEvents[0]!.id;
    const s2 = reduce(s1, { type: "devp-undo", id,
      stamp: stamp("emp-028", "hr"), approverId: null } as Action);
    expect(devView(s2).plans).toHaveLength(4);
    expect(s2.devEvents[0]!.undone).toBe(true);
    expect(reduce(s2, { type: "devp-undo", id,
      stamp: stamp("emp-028", "hr"), approverId: null } as Action)).toBe(s2);
  });
  it("gives an employee and IT no step to write (only their own sign-off)",
    () => {
      const s = on();
      const goal: Payload = { kind: "goal", personId: "emp-018",
        title: "t", measure: "m", target: "2027-01-31" };
      expect(run(s, goal, "emp-017", "employee", "emp-016")).toBe(s);
      expect(run(s, goal, "emp-030", "it", null)).toBe(s);
      expect(run(s, goal, "emp-016", "manager", "emp-016")).not.toBe(s);
    });
  it("refuses a manager's step for someone who is not their report",
    () => {
      const s = on();
      const goal: Payload = { kind: "goal", personId: "emp-012",
        title: "t", measure: "m", target: "2027-01-31" };
      expect(run(s, goal, "emp-016", "manager", "emp-011")).toBe(s);
    });
  it("a sign-off is final, and the trail names nobody", () => {
    const s = on();
    const sign: Payload = { kind: "sign", personId: "emp-018",
      who: "manager" };
    const s1 = run(s, sign, "emp-016", "manager", "emp-016");
    expect(s1).not.toBe(s);
    const line = auditFor({ type: "devp-do", p: sign, stamp:
      stamp("emp-016", "manager"), approverId: "emp-016" } as Action, s, d);
    expect(line!.action).toBe("people.devplan-signed-off");
    expect(line!.summary).not.toMatch(/Rafiq|Hossain|emp-0/);
  });
});

describe("development plan audit", () => {
  it("writes one line for each step, and one for an undo", () => {
    const s = on();
    const pick: Payload[] = [{ kind: "open", personId: "emp-020" },
      { kind: "goal", personId: "emp-019", title: "t", measure: "m",
        target: "2027-01-31" },
      { kind: "action", personId: "emp-019", type: "course", title: "t",
        provider: "p", start: "2027-01-01", due: "2027-01-31" },
      { kind: "skill", personId: "emp-019", skillId: "sk-cash", level: 1 },
      { kind: "checkin", personId: "emp-019", note: "n", status: "done",
        goalId: null }];
    for (const p of pick) {
      const a = { type: "devp-do", p, stamp: stamp("emp-028", "hr"),
        approverId: null } as Action;
      const line = auditFor(a, s, d);
      expect(line, p.kind).not.toBeNull();
      expect(line!.action).toMatch(/^people\.devplan-/);
    }
    const s1 = run(s, pick[0]!);
    const undo = { type: "devp-undo", id: s1.devEvents[0]!.id,
      stamp: stamp("emp-028", "hr"), approverId: null } as Action;
    expect(auditFor(undo, s1, d)!.action).toBe("people.devplan-undone");
  });
});

describe("navigation and the switch", () => {
  const ids = (r: Role): string[] => areasFor(r)
    .filter((a) => a.id.startsWith("devplan.")).map((a) => a.id);
  it("shows the plans to HR, the GM, the line manager and the employee",
    () => {
      on();
      expect(ids("hr")).toEqual(["devplan.plans"]);
      expect(ids("gm")).toEqual(["devplan.plans"]);
      expect(ids("manager")).toEqual(["devplan.plans"]);
      expect(ids("employee")).toEqual(["devplan.plans"]);
      expect(ids("it")).toEqual([]);
    });
  it("shows nothing while the switch is off", () => {
    resetTalent();
    expect(ids("hr")).toEqual([]);
  });
  it("is registered with ids that start with its feature id", () => {
    expect(registry().sections()).toContain("talent-devplan");
    for (const a of AREAS) expect(a.id.startsWith("devplan.")).toBe(true);
    expect(ALL_AREAS.map((a) => a.id)).toContain("devplan.plans");
  });
  it("its Arabic and English words are both present", () => {
    const en = sayIn("en");
    const ar = sayIn("ar");
    expect(en("title")).toBe("Development plans");
    expect(ar("title")).not.toBe(en("title"));
    for (const k of Object.keys(W) as (keyof typeof W)[]) {
      expect(W[k].en.length, k).toBeGreaterThan(0);
      expect(W[k].ar.length, k).toBeGreaterThan(0);
    }
  });
});
