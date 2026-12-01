import { afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor } from "../../src/nav/registry";
import { mirrorTalent, resetTalent, TALENT_OFF }
  from "../../src/talentx/switch/mirror";
import { refusal, type Payload, type Stamp }
  from "../../src/talentx/succession/model";
import { succView } from "../../src/talentx/succession/state";
import { AREAS } from "../../src/talentx/succession/areas";
import { W, sayIn } from "../../src/talentx/succession/words";

const d = buildDemoSource().at({});
const stamp = (role: Role): Stamp => ({ by: "emp-028", role,
  on: d.people.asOf });
const run = (s: DemoState, p: Payload, role: Role = "hr"): DemoState =>
  reduce(s, { type: "succ-do", p, stamp: stamp(role) } as Action);
const off = (s: DemoState): DemoState => ({ ...s,
  talentOn: { ...s.talentOn, succession: false } });

afterEach(() => resetTalent());

/** The module as HR sees it once the switch is on (the seed shows). */
const ON: DemoState = { ...INITIAL, talentOn: { ...INITIAL.talentOn,
  succession: true } };
/** With the succession extras on as well (impact, actions, reviews). */
const EXT: DemoState = { ...ON, talentOn: { ...ON.talentOn,
  succext: true } };

describe("succession reducer", () => {
  it("is on by default (live on the candidate); the seed shows while " +
    "the switch is on, and is empty when it is off", () => {
    expect(INITIAL.talentOn.succession).toBe(true);
    expect(succView(INITIAL).roles).toHaveLength(3);
    const OFF = { ...INITIAL, talentOn: { ...INITIAL.talentOn,
      succession: false } };
    expect(succView(OFF).roles).toHaveLength(0);
  });
  it("does, refuses and undoes", () => {
    const mark: Payload = { kind: "mark", jobKey: "teller",
      reason: "Many tellers leave", risk: "low", impact: "high",
      impactWhy: "Branches would close their tills" };
    const s1 = run(ON, mark);
    expect(s1).not.toBe(INITIAL);
    expect(succView(s1).roles).toHaveLength(4);
    expect(run(s1, mark)).toBe(s1);
    const id = s1.succEvents[0]!.id;
    const s2 = reduce(s1, { type: "succ-undo", id,
      stamp: stamp("hr") } as Action);
    expect(succView(s2).roles).toHaveLength(3);
    expect(s2.succEvents[0]!.undone).toBe(true);
    expect(reduce(s2, { type: "succ-undo", id,
      stamp: stamp("hr") } as Action)).toBe(s2);
  });
  it("gives employee, manager and IT no rights", () => {
    const mark: Payload = { kind: "mark", jobKey: "teller", reason: "r",
      risk: "low", impact: "low", impactWhy: "r" };
    for (const r of ["employee", "manager", "it"] as Role[]) {
      expect(run(ON, mark, r)).toBe(ON);
    }
    expect(run(ON, mark, "gm")).not.toBe(ON);
  });
  it("navigation shows none of it to those roles", () => {
    mirrorTalent({ ...TALENT_OFF, succession: true });
    const ids = (r: Role) => areasFor(r).filter((a) =>
      a.id.startsWith("succession.")).map((a) => a.id);
    expect(ids("employee")).toEqual([]);
    expect(ids("manager")).toEqual([]);
    expect(ids("it")).toEqual([]);
    expect(ids("hr")).toHaveLength(3);
    expect(ids("gm")).toHaveLength(3);
    mirrorTalent({ ...TALENT_OFF });
  });
  it("is empty and refuses while the switch is off", () => {
    const o = off(ON);
    expect(succView(o).roles).toHaveLength(0);
    expect(run(o, { kind: "mark", jobKey: "teller", reason: "r",
      risk: "low", impact: "low", impactWhy: "r" })).toBe(o);
  });
});

describe("succession audit", () => {
  const kinds: Payload[] = [
    { kind: "mark", jobKey: "teller", reason: "r", risk: "low",
      impact: "low", impactWhy: "r" },
    { kind: "edit", jobKey: "branch-manager", reason: "new", risk: "high",
      impact: "high", impactWhy: "new" },
    { kind: "unmark", jobKey: "finance-manager", reason: "r" },
    { kind: "nominate", jobKey: "branch-manager", personId: "emp-007",
      readiness: "now", note: "n", action: "Shadow", due: "2027-01-31" },
    { kind: "ready", jobKey: "branch-manager", personId: "emp-005",
      readiness: "now", note: "", action: "Shadow", due: "2027-01-31" },
    { kind: "withdraw", jobKey: "branch-manager", personId: "emp-005",
      reason: "r" },
    { kind: "pool", name: "Tellers to watch", purpose: "" },
    { kind: "pool-close", poolId: "seed-13" },
    { kind: "review", poolId: "seed-10", due: "2027-01-31" },
    { kind: "add", poolId: "seed-10", personId: "emp-007", reason: "r" },
    { kind: "drop", poolId: "seed-10", personId: "emp-005", reason: "r" },
  ];
  it("writes one line for each action, naming nobody", () => {
    for (const p of kinds) {
      const a = { type: "succ-do", p, stamp: stamp("hr") } as Action;
      const next = reduce(EXT, a);
      expect(next, p.kind).not.toBe(EXT);
      const line = auditFor(a, EXT, d);
      expect(line, p.kind).not.toBeNull();
      expect(line!.action).toMatch(/^people\.succession-/);
      expect(line!.summary).not.toMatch(/Aisha|Maria|Noora|Ayesha|emp-0/);
    }
  });
  it("writes a line for an undo", () => {
    const s1 = run(EXT, kinds[0]!);
    const a = { type: "succ-undo", id: s1.succEvents[0]!.id,
      stamp: stamp("hr") } as Action;
    expect(auditFor(a, s1, d)!.action).toBe("people.succession-undone");
  });
});

describe("succession extras switch (succext, default off)", () => {
  // The pre-branch picture (b27cea33), written out in full: the seed's
  // three critical roles, six successors, two pools and three members.
  const HR_STAMP = { by: "emp-028", role: "hr", on: "2026-09-02" };
  const PRE_ROLES = [
    { jobKey: "head-of-corporate", risk: "high", stamp: { ...HR_STAMP },
      reason: "One head leads all corporate clients; no deputy." },
    { jobKey: "branch-manager", risk: "medium",
      stamp: { by: "emp-001", role: "gm", on: "2026-09-02" },
      reason: "Two branches, each run by one manager." },
    { jobKey: "finance-manager", risk: "high",
      stamp: { by: "emp-028", role: "hr", on: "2026-09-03" },
      reason: "Month end close depends on one person." },
  ];
  const PRE_POOLS = [
    { id: "seed-10", name: "Future branch managers",
      purpose: "People who could run a branch within three years.",
      stamp: { by: "emp-028", role: "hr", on: "2026-09-15" } },
    { id: "seed-13", name: "Finance leaders",
      purpose: "Accountants who could lead a finance team.",
      stamp: { by: "emp-001", role: "gm", on: "2026-09-16" } },
  ];

  it("off: the picture is the pre-branch one, with no extra keys", () => {
    const v = succView(ON);
    expect(v.roles).toStrictEqual(PRE_ROLES);
    expect(v.successors).toHaveLength(6);
    expect(v.successors[0]).toStrictEqual({ jobKey: "head-of-corporate",
      personId: "emp-012", readiness: "now",
      note: "Has covered the head during leave.",
      stamp: { by: "emp-028", role: "hr", on: "2026-09-10" } });
    expect(v.pools).toStrictEqual(PRE_POOLS);
    expect(v.members).toHaveLength(3);
  });
  it("off: a seed-only replay adds no extra fields to any row", () => {
    const v = succView(ON);
    for (const r of v.roles) expect(Object.keys(r).sort()).toEqual(
      ["jobKey", "reason", "risk", "stamp"]);
    for (const x of v.successors) expect(Object.keys(x).sort()).toEqual(
      ["jobKey", "note", "personId", "readiness", "stamp"]);
    for (const x of v.pools) expect(Object.keys(x).sort()).toEqual(
      ["id", "name", "purpose", "stamp"]);
  });
  it("on: the extras appear (impact, actions, review dates)", () => {
    const v = succView(EXT);
    expect(v.roles[0]).toMatchObject({ impact: "high",
      impactWhy: "Corporate clients would lose their named contact." });
    expect(v.successors[0]).toMatchObject({ action:
      "Lead two client reviews without the head present.",
      due: "2026-12-15" });
    expect(v.pools[0]!.review).toBe("2026-10-01");
    expect(v.pools[1]!.review).toBe("2026-11-30");
  });
  it("off: a review is refused and cannot be taken back", () => {
    const rv: Payload = { kind: "review", poolId: "seed-10",
      due: "2026-12-01" };
    expect(refusal(succView(EXT), rv, false)).toBe("off");
    expect(run(ON, rv)).toBe(ON);
    const s1 = run(EXT, rv);
    const id = s1.succEvents[0]!.id;
    expect(reduce(ON, { type: "succ-undo", id,
      stamp: stamp("hr") } as Action)).toBe(ON);
  });
  it("off: a step needs no development action or impact wording", () => {
    const nom: Payload = { kind: "nominate", jobKey: "finance-manager",
      personId: "emp-013", readiness: "later", note: "n", action: "",
      due: "" };
    const s1 = run(ON, nom);
    expect(s1).not.toBe(ON);
    const row = succView(s1).successors.find((x) =>
      x.personId === "emp-013")!;
    expect(Object.keys(row)).not.toContain("action");
    const mark: Payload = { kind: "mark", jobKey: "teller", reason: "r",
      risk: "low", impact: "medium", impactWhy: "" };
    expect(run(ON, mark)).not.toBe(ON);
    expect(refusal(succView(ON), mark, true)).toBe("reason");
  });
  it("off: the audit keeps the pre-branch wording of edits and changes",
    () => {
      const edit: Payload = { kind: "edit", jobKey: "branch-manager",
        reason: "new", risk: "high", impact: "low", impactWhy: "" };
      const a = { type: "succ-do", p: edit, stamp: stamp("hr") } as Action;
      expect(auditFor(a, ON, d)!.summary).toContain(
        "changed the reason or risk of a critical role");
      expect(auditFor(a, EXT, d)!.summary).toContain(
        "changed the reason, risk or impact of a critical role");
    });
  it("off: the seed sits with the pre-branch rows of the report", () => {
    expect(succView(ON).successors.map((x) => x.readiness)).toEqual(
      ["now", "soon", "later", "later", "emergency", "soon"]);
  });
});

describe("registration and Arabic", () => {
  it("the module loads with unique ids", () => {
    expect(registry().sections()).toContain("talent-succession");
    const ids = ALL_AREAS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(AREAS.every((a) => a.roles?.join() === "hr,gm")).toBe(true);
    expect(AREAS.every((a) => a.noIt === true)).toBe(true);
  });
  it("every string has Arabic with the same placeholders", () => {
    const ph = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, v] of Object.entries(W)) {
      expect(v.ar.trim(), k).not.toBe("");
      expect(ph(v.ar), k).toBe(ph(v.en));
      expect(/[؀-ۿ]/.test(v.ar) || k === "score", k).toBe(true);
      expect(v.en + v.ar, k).not.toMatch(/approv/i);
    }
    for (const a of AREAS) expect(a.label.ar.trim()).not.toBe("");
    expect(sayIn("ar")("members", { n: 3 })).toContain("3");
  });
});
