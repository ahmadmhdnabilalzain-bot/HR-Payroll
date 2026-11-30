import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { candViews } from "../../src/recruiting/log";
import { registry } from "../../src/kernel/registry";
import { rightsOf } from "../../src/talentx/assess/access";
import { AREAS } from "../../src/talentx/assess/areas";
import { candidateExtras } from "../../src/talentx/assess/ports";
import { visible, worldFor } from "../../src/talentx/assess/results";
import { W, sayIn } from "../../src/talentx/assess/words";
import { resetTalent } from "../../src/talentx/switch/mirror";
import {
  refusal, undoProblem, type AssessAction, type AssessOp,
} from "../../src/talentx/assess/state";

const d = buildDemoSource().at({});
const AT = "2026-10-27";
const on = (role: Role): DemoState => ({ ...INITIAL, role, meId: null,
  seatGrants: [], talentOn: { ...INITIAL.talentOn, assess: true } });
const off = (role: Role): DemoState => ({ ...on(role),
  talentOn: { ...INITIAL.talentOn, assess: false } });
const act = (s: DemoState, a: AssessAction): DemoState =>
  reduce(s, a as Action);
const doOp = (s: DemoState, op: AssessOp, role: Role = s.role,
  by = personFor(d, role)): DemoState =>
  act(s, { type: "assess-do", op, by, role, at: AT });
const undo = (s: DemoState, seq: number, role: Role = s.role,
  by = personFor(d, role)): DemoState =>
  act(s, { type: "assess-undo", seq, by, role, at: AT });

const slotOp: AssessOp = { kind: "slot", candidateId: "cand-013",
  startsAt: "2026-11-05T09:30", link: "https://meet.example.com/x",
  panelIds: ["emp-016", "emp-011"] };
const rated = { skills: 4, comm: 3, judgement: 4, fit: 5 };
const mgr = personFor(d, "manager");

describe("slots and links", () => {
  it("HR adds a slot with an https link and can take it back", () => {
    const s = doOp(on("hr"), slotOp);
    expect(s.assessLog).toHaveLength(1);
    expect(worldFor(s).slots.find((x) => x.id === "slot-1")?.link)
      .toBe("https://meet.example.com/x");
    const gone = undo(s, 1);
    expect(worldFor(gone).slots.some((x) => x.id === "slot-1")).toBe(false);
    expect(gone.assessLog[0]?.undone).toBe(true);
  });
  it("refuses a link that is not https, same state object", () => {
    const s = on("hr");
    expect(doOp(s, { ...slotOp, link: "http://meet.example.com/x" }))
      .toBe(s);
    expect(doOp(s, { kind: "link", slotId: "slot-s2",
      link: "ftp://x.example.com" })).toBe(s);
    expect(doOp(s, { ...slotOp, panelIds: [] })).toBe(s);
    expect(doOp(s, { ...slotOp, startsAt: "tomorrow" })).toBe(s);
  });
  it("sets and changes the link of a seeded slot", () => {
    const op: AssessOp = { kind: "link", slotId: "slot-s2",
      link: "https://teams.example.com/l/abc" };
    const s = doOp(on("hr"), op);
    expect(worldFor(s).slots.find((x) => x.id === "slot-s2")?.link)
      .toBe("https://teams.example.com/l/abc");
    expect(doOp(s, op)).toBe(s);
    expect(worldFor(undo(s, 1)).slots.find((x) => x.id === "slot-s2")
      ?.link).toBe("");
  });
  it("only HR edits", () => {
    for (const r of ["gm", "manager", "employee", "it"] as const) {
      const s = on(r);
      expect(doOp(s, slotOp)).toBe(s);
    }
  });
});

describe("scorecards", () => {
  const card: AssessOp = { kind: "card", slotId: "slot-s1",
    interviewerId: mgr, ratings: rated, notes: { skills: "Clear." } };
  it("a panel interviewer files once, and can undo then file again", () => {
    const s = doOp(on("manager"), card);
    expect(worldFor(s).cards.filter((c) => c.slotId === "slot-s1"))
      .toHaveLength(3);
    expect(doOp(s, card)).toBe(s);
    const back = undo(s, 1);
    expect(worldFor(back).cards.filter((c) => c.slotId === "slot-s1"))
      .toHaveLength(2);
    expect(doOp(back, card).assessLog).toHaveLength(2);
  });
  it("is refused for someone else, off the panel or half rated", () => {
    const s = on("manager");
    expect(doOp(s, { ...card, interviewerId: "emp-011" })).toBe(s);
    expect(doOp(s, { ...card, slotId: "slot-s2" })).toBe(s);
    expect(doOp(s, { ...card, ratings: { skills: 3 } })).toBe(s);
    expect(doOp(s, { ...card, ratings: { ...rated, fit: 6 } })).toBe(s);
    expect(doOp(on("hr"), card)).toStrictEqual(on("hr"));
    expect(refusal(on("employee"), card, mgr, "employee")).toBe("who");
  });
  it("cannot take back a slot that has a scorecard", () => {
    const s = doOp(on("hr"), { ...slotOp, candidateId: "cand-013" });
    const withCard = doOp(s, { kind: "card", slotId: "slot-1",
      interviewerId: mgr, ratings: rated, notes: {} }, "manager");
    expect(withCard.assessLog).toHaveLength(2);
    expect(undoProblem(withCard, 1, personFor(d, "hr"), "hr"))
      .toBe("used");
    expect(undo(withCard, 1)).toBe(withCard);
  });
  it("only the author or HR takes a step back", () => {
    const s = doOp(on("manager"), card);
    expect(undo(s, 1, "gm")).toBe(s);
    expect(undo(s, 1, "hr").assessLog[0]?.undone).toBe(true);
    expect(undo(s, 9)).toBe(s);
  });
});

describe("question sets", () => {
  const q = { id: "q1", text: "Pick", multiple: false, points: 5,
    options: [{ id: "a", text: "A" }, { id: "b", text: "B" }],
    correct: ["a"] };
  it("builds, assigns, takes answers once and scores them", () => {
    let s = doOp(on("hr"), { kind: "set", title: "Basics",
      questions: [q] });
    s = doOp(s, { kind: "assign", setId: "set-1",
      candidateId: "cand-013" });
    const dup = doOp(s, { kind: "assign", setId: "set-1",
      candidateId: "cand-013" });
    expect(dup).toBe(s);
    s = doOp(s, { kind: "answers", assignId: "asg-2",
      answers: { q1: ["a"] } });
    const a = worldFor(s).assigns.find((x) => x.id === "asg-2")!;
    expect(a.answers).toEqual({ q1: ["a"] });
    expect(doOp(s, { kind: "answers", assignId: "asg-2",
      answers: { q1: ["b"] } })).toBe(s);
    expect(doOp(s, { kind: "set", title: "", questions: [q] })).toBe(s);
  });
  it("refuses answers outside the options and takes the set back only "
    + "while unused", () => {
    let s = doOp(on("hr"), { kind: "set", title: "T", questions: [q] });
    s = doOp(s, { kind: "assign", setId: "set-1", candidateId: "cand-013" });
    expect(doOp(s, { kind: "answers", assignId: "asg-2",
      answers: { q1: ["z"] } })).toBe(s);
    expect(doOp(s, { kind: "answers", assignId: "asg-2",
      answers: { q1: ["a", "b"] } })).toBe(s);
    expect(undo(s, 1)).toBe(s);
    expect(undo(undo(s, 2), 1).assessLog.every((e) => e.undone)).toBe(true);
  });
  it("keeps the pass mark as a setting with an undo", () => {
    let s = doOp(on("hr"), { kind: "mark", value: 80 });
    expect(worldFor(s).passMark).toBe(80);
    expect(doOp(s, { kind: "mark", value: 0 })).toBe(s);
    expect(doOp(s, { kind: "mark", value: 101 })).toBe(s);
    s = undo(s, 1);
    expect(worldFor(s).passMark).toBe(60);
  });
});

describe("audit", () => {
  it("writes a line for every action and never a detail", () => {
    const ops: AssessOp[] = [slotOp,
      { kind: "link", slotId: "slot-s2", link: "https://m.example.com/q" },
      { kind: "set", title: "Secret title", questions: [{ id: "q1",
        text: "Q", multiple: false, points: 1, correct: ["a"],
        options: [{ id: "a", text: "A" }, { id: "b", text: "B" }] }] },
      { kind: "mark", value: 70 }];
    let s = on("hr");
    for (const op of ops) {
      const a: AssessAction = { type: "assess-do", op, by: "emp-028",
        role: "hr", at: AT };
      const line = auditFor(a as Action, s, d);
      expect(line?.action).toMatch(/^people\.assess-/);
      expect(line?.summary).not.toMatch(/https|Secret|\d{2}/);
      s = act(s, a);
    }
    const u = auditFor({ type: "assess-undo", seq: 1, by: "emp-028",
      role: "hr", at: AT } as Action, s, d);
    expect(u?.action).toBe("people.assess-slot-added-undone");
    const c = auditFor({ type: "assess-do", by: mgr, role: "manager",
      at: AT, op: { kind: "card", slotId: "slot-s1", interviewerId: mgr,
        ratings: rated, notes: {} } } as Action, on("manager"), d);
    expect(c?.action).toBe("people.assess-scorecard-filed");
    expect(c?.summary).not.toMatch(/[345] of/);
  });
});

describe("access and masking", () => {
  const cand = (id: string) => candViews(d, INITIAL)
    .find((c) => c.id === id)!;
  const slots = worldFor(on("hr")).slots;
  it("HR edits and sees everything, the GM reads it all", () => {
    expect(rightsOf(d, on("hr"), cand("cand-005"), slots))
      .toEqual({ open: true, edit: true, private: true });
    expect(rightsOf(d, on("gm"), cand("cand-013"), slots))
      .toEqual({ open: true, edit: false, private: true });
  });
  it("a hiring manager reads own candidates without private details", () => {
    const r = rightsOf(d, on("manager"), cand("cand-005"), slots);
    expect(r).toEqual({ open: true, edit: false, private: false });
    const seen = visible(d, on("manager")).map((v) => v.cand.id);
    expect(seen).toContain("cand-005");
    expect(seen.length).toBeLessThanOrEqual(visible(d, on("hr")).length);
    expect(visible(d, on("manager")).every((v) => !v.rights.private))
      .toBe(true);
  });
  it("IT and the employee see no candidate", () => {
    expect(visible(d, on("it"))).toEqual([]);
    expect(visible(d, on("employee"))).toEqual([]);
  });
  it("areas keep IT and the employee out and carry the prefix", () => {
    for (const a of AREAS) {
      expect(a.id.startsWith("assess.")).toBe(true);
      expect(a.roles).not.toContain("it");
      expect(a.roles).not.toContain("employee");
      expect(a.status).toBe("live");
    }
  });
});

describe("candidateExtras port", () => {
  it("returns slots, scorecards and scores for an allowed seat", () => {
    const x = candidateExtras(d, on("hr"), "cand-005")!;
    expect(x.slots).toHaveLength(1);
    expect(x.slots[0]?.slot.link).toMatch(/^https:/);
    expect(x.slots[0]?.summary.average).toBe(3.9);
    expect(x.slots[0]?.summary.spread).toBe(0.8);
    expect(x.assessments[0]?.score?.percent).toBe(50);
    expect(x.assessments[0]?.score?.pass).toBe(false);
    expect(JSON.stringify(x)).not.toMatch(/@mail|expectation|\+971/);
  });
  it("is null when off, unknown, or the seat may not open it", () => {
    expect(candidateExtras(d, off("hr"), "cand-005")).toBeNull();
    expect(candidateExtras(d, on("hr"), "cand-999")).toBeNull();
    expect(candidateExtras(d, on("it"), "cand-005")).toBeNull();
    expect(candidateExtras(d, on("employee"), "cand-005")).toBeNull();
    expect(candidateExtras(d, on("manager"), "cand-005")).not.toBeNull();
  });
  it("shows nothing of the seed while off", () => {
    resetTalent();
    expect(worldFor(off("hr")).slots).toEqual([]);
  });
});

describe("words and registration", () => {
  const ph = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1]!).sort();
  it("has Arabic for every string with the same placeholders", () => {
    for (const [k, v] of Object.entries(W)) {
      expect(v.ar.trim(), k).not.toBe("");
      expect(ph(v.ar), k).toEqual(ph(v.en));
      expect(`${v.en} ${v.ar}`, k).not.toMatch(/approved|معتمد/i);
    }
    expect(sayIn("ar")("card.by", { name: "س", mean: 4 })).toContain("4");
    for (const a of AREAS) expect(a.label.ar.trim()).not.toBe("");
  });
  it("registers one module with its section, areas and slice", () => {
    const r = registry();
    expect(() => r.check()).not.toThrow();
    expect(r.sections()).toContain("talent-assess");
    expect(r.areas().filter((a) => a.id.startsWith("assess.")))
      .toHaveLength(3);
    expect(r.audit().has("assess-do")).toBe(true);
    expect(r.audit().has("assess-undo")).toBe(true);
    expect(r.slices().initial).toHaveProperty("assessLog");
  });
});
