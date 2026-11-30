import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { audienceText, groupOf, membersOf } from "../../src/engage/people";
import { engageView, phaseOf, waitingFor } from "../../src/engage/model";
import { resultsOf } from "../../src/engage/results";
import { newSurveyId } from "../../src/engage/state";
import { AR, EN, sayIn } from "../../src/engage/words";
import { answerProblems, draftProblems, hasCashValue, kudoProblems,
  publishProblems } from "../../src/engage/validate";
import { visibleKudos } from "../../src/engage/wall";
import type { Question, Response, SurveyDef } from "../../src/engage/types";

const src = buildDemoSource();
const d = src.at({});
const start = (role: DemoState["role"] = "hr"): DemoState =>
  ({ ...INITIAL, role });
const run = (s: DemoState, a: Action): DemoState => {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
};
const last = (s: DemoState): string => s.auditAdded.at(-1)?.summary ?? "";
const view = (s: DemoState) => engageView(d, s);

describe("the seed", () => {
  const v = view(start());
  it("has a closed, an open and a draft survey on the demo clock", () => {
    expect(v.today).toBe("2026-10-27");
    const by = Object.fromEntries(v.surveys.map((x) => [x.def.id, x.phase]));
    expect(by).toEqual({ "sv-q3-engagement": "closed",
      "sv-q4-wellbeing": "open", "sv-draft-joiners": "draft" });
  });
  it("has ten recognition posts, none with an amount", () => {
    expect(v.kudos).toHaveLength(10);
    for (const k of v.kudos) expect([k.id, hasCashValue(k.message)])
      .toEqual([k.id, false]);
  });
  it("keeps no person with an anonymous answer", () => {
    const closed = v.survey("sv-q3-engagement")!;
    expect(closed.responses.length).toBe(closed.answered.length);
    for (const r of closed.responses) expect("by" in r).toBe(false);
  });
  it("shows big teams and holds small ones back, with the reason", () => {
    const r = v.survey("sv-q3-engagement")!;
    const res = resultsOf(r.def.questions, r.responses, r.min);
    const g = (n: string) => res.groups.find((x) => x.group === n)!;
    expect(res.shown).toBe(true);
    expect(g("Retail and branches").hidden).toBe(false);
    expect(g("Operations").hidden).toBe(false);
    expect(g("Corporate banking")).toMatchObject({ hidden: true,
      why: "small", n: null, results: null });
    for (const x of res.groups.filter((y) => y.hidden)) {
      expect(JSON.stringify(x)).not.toMatch(/"mean"|"counts"|"yes"/);
    }
  });
});

describe("results and the group-size rule", () => {
  const qs: Question[] = [{ id: "q", kind: "rating", text: "t",
    options: [] }];
  const rs = (g: string, n: number, v = 4): Response[] =>
    Array.from({ length: n }, () => ({ group: g, answers: { q: v } }));
  it("shows nothing at all under the minimum", () => {
    const r = resultsOf(qs, rs("A", 4), 5);
    expect(r.shown).toBe(false);
    expect(r.overall).toBeNull();
    expect(r.groups.every((x) => x.hidden)).toBe(true);
  });
  it("holds one more team back when exactly one was small", () => {
    const r = resultsOf(qs, [...rs("A", 6), ...rs("B", 9), ...rs("C", 2)], 5);
    const hidden = r.groups.filter((x) => x.hidden);
    expect(hidden.map((x) => [x.group, x.why]))
      .toEqual([["A", "secondary"], ["C", "small"]]);
  });
  it("never lets the minimum go under five", () => {
    expect(resultsOf(qs, rs("A", 4), 2).min).toBe(2);
    expect(draftProblems({ ...base(), minGroup: 3 })
      .map((p) => p.key)).toContain("pb.min");
  });
  it("means, counts and comments are worked out from the answers", () => {
    const r = resultsOf([
      { id: "a", kind: "rating", text: "", options: [] },
      { id: "b", kind: "multi", text: "", options: ["x", "y"] },
      { id: "c", kind: "text", text: "", options: [] }],
    [1, 2, 3, 4, 5].map((n): Response => ({ group: "G", answers:
      { a: n, b: n < 3 ? ["x"] : ["x", "y"], c: `note ${String(n)}` } })), 5);
    const o = r.overall!;
    expect(o[0]).toMatchObject({ n: 5, mean: 3, dist: [1, 1, 1, 1, 1] });
    expect(o[1]!.counts).toEqual({ x: 5, y: 3 });
    expect(o[2]!.comments).toHaveLength(5);
    expect(r.groups[0]!.results![2]!.comments).toBeUndefined();
  });
});

function base(): SurveyDef {
  return { id: "sv-x", title: "T", intro: "", audience: { kind: "company" },
    anonymous: true, minGroup: 5, opensOn: "2026-10-27",
    closesOn: "2026-11-10", closedNow: false, status: "draft",
    questions: [{ id: "q1", kind: "rating", text: "How?", options: [] }],
    createdBy: "emp-028" };
}

describe("what may be saved", () => {
  it("names what stops a draft and a publish", () => {
    expect(draftProblems({ ...base(), title: " " }).map((p) => p.key))
      .toEqual(["pb.title"]);
    expect(draftProblems({ ...base(), closesOn: "2026-10-01" })
      .map((p) => p.key)).toEqual(["pb.order"]);
    const bad = { ...base(), questions: [
      { id: "q1", kind: "single" as const, text: "", options: ["a"] }] };
    expect(publishProblems(bad, "2026-10-27").map((p) => p.key))
      .toEqual(["pb.wording", "pb.options"]);
    expect(publishProblems({ ...base(), closesOn: "2026-10-27" },
      "2026-10-28").map((p) => p.key)).toEqual(["pb.past"]);
    expect(publishProblems(base(), "2026-10-27")).toEqual([]);
  });
  it("refuses any cash value on a post", () => {
    for (const m of ["Thanks, here is AED 500", "a bonus for you",
      "10 points for this", "worth $20", "a voucher", "5 dirhams"]) {
      expect([m, hasCashValue(m)]).toEqual([m, true]);
    }
    const k = { from: "emp-017", to: "emp-020", category: "teamwork" as const,
      on: "2026-10-27", message: "Thank you for the help today." };
    expect(kudoProblems(k)).toEqual([]);
    expect(kudoProblems({ ...k, to: "emp-017" }).map((p) => p.key))
      .toEqual(["pb.self"]);
    expect(kudoProblems({ ...k, message: "ok" }).map((p) => p.key))
      .toEqual(["pb.short"]);
  });
  it("checks answers", () => {
    const def = base();
    expect(answerProblems(def, {}).map((p) => p.key)).toEqual(["pb.one"]);
    expect(answerProblems(def, { q1: 9 }).map((p) => p.key))
      .toEqual(["pb.rating"]);
    expect(answerProblems(def, { q1: 3 })).toEqual([]);
  });
});

describe("answering, once and anonymously", () => {
  const open = "sv-q4-wellbeing";
  const answer = (s: DemoState, by: string, anon = true): DemoState =>
    run(s, { type: "engage-answer", surveyId: open, by, group: "Operations",
      answers: { w1: 4 }, anonymous: anon });
  it("takes one answer a person and keeps no name with it", () => {
    let s = start("employee");
    expect(waitingFor(d, view(s), "emp-017").map((r) => r.def.id))
      .toEqual([open]);
    s = answer(s, "emp-017");
    s = answer(s, "emp-017");
    expect(s.engage.responses[open]).toHaveLength(1);
    expect(s.engage.responses[open]![0]).toEqual({ group: "Operations",
      answers: { w1: 4 } });
    expect(waitingFor(d, view(s), "emp-017")).toEqual([]);
    expect(last(s)).toBe("Jose Reyes answered a survey.");
  });
  it("keeps the order of answers by content, not by time", () => {
    let s = start("employee");
    for (const [by, v] of [["emp-017", 5], ["emp-018", 1], ["emp-019", 3]] as
      const) {
      s = run(s, { type: "engage-answer", surveyId: open, by,
        group: "Operations", answers: { w1: v }, anonymous: true });
    }
    expect(s.engage.responses[open]!.map((r) => r.answers.w1))
      .toEqual([1, 3, 5]);
    expect(s.engage.answered[open]).toEqual(["emp-017", "emp-018",
      "emp-019"]);
  });
  it("keeps the name only on a named survey", () => {
    const s = answer(start("employee"), "emp-017", false);
    expect(s.engage.responses[open]![0]!.by).toBe("emp-017");
  });
  it("never moves anything outside its own slice", () => {
    const s0 = start("hr");
    const s1 = answer(s0, "emp-017");
    const { engage: _a, auditAdded: _b, ...rest0 } = s0;
    const { engage: _c, auditAdded: _d, ...rest1 } = s1;
    expect(rest1).toEqual(rest0);
  });
});

describe("surveys made in the demo", () => {
  it("saves a draft, publishes it, closes it, each with an audit line",
    () => {
      let s = start("hr");
      const id = newSurveyId(s);
      const def = { ...base(), id };
      s = run(s, { type: "engage-survey", op: "save", def });
      expect(view(s).survey(id)!.phase).toBe("draft");
      expect(last(s)).toBe('Fatima Al Ketbi saved the survey "T" as a ' +
        "draft.");
      expect(newSurveyId(s)).not.toBe(id);
      s = run(s, { type: "engage-survey", op: "publish",
        def: { ...def, status: "published" } });
      expect(view(s).survey(id)!.phase).toBe("open");
      expect(last(s)).toContain("published the survey");
      s = run(s, { type: "engage-survey", op: "close",
        def: { ...def, status: "published", closedNow: true,
          closesOn: "2026-10-27" } });
      expect(view(s).survey(id)!.phase).toBe("closed");
      expect(last(s)).toBe('Fatima Al Ketbi closed the survey "T".');
    });
  it("works out the phase from the demo clock", () => {
    const p = { ...base(), status: "published" as const };
    expect(phaseOf(p, "2026-10-26")).toBe("scheduled");
    expect(phaseOf(p, "2026-11-10")).toBe("open");
    expect(phaseOf(p, "2026-11-11")).toBe("closed");
    expect(phaseOf({ ...p, closedNow: true }, "2026-10-28")).toBe("closed");
  });
  it("counts who is asked and groups them", () => {
    const ops = { kind: "department" as const, departmentId: "dept-ops" };
    expect(membersOf(d, ops)).toHaveLength(5);
    expect(audienceText(d, ops)).toBe("Operations");
    expect(groupOf(d, "emp-017", ops)).toBe("Arjun Menon's team");
    expect(groupOf(d, "emp-016", ops)).toBe("Operations leadership");
    expect(groupOf(d, "emp-017", { kind: "company" })).toBe("Operations");
    expect(membersOf(d, { kind: "team", managerId: "emp-016" }))
      .toHaveLength(5);
  });
});

describe("recognition", () => {
  const give = (s: DemoState): DemoState => run(s, { type: "engage-kudo",
    kudo: { from: "emp-017", to: "emp-020", category: "learning",
      message: "Thanks for the walk-through.", on: "2026-10-27" } });
  it("adds a post with an audit line that carries no message", () => {
    const s = give(start("employee"));
    expect(view(s).kudos[0]!.message).toBe("Thanks for the walk-through.");
    expect(last(s)).toBe("Jose Reyes gave recognition to Nimal Perera " +
      "for Learning.");
  });
  it("hides a post with a reason for everyone but HR, and restores it",
    () => {
      let s = give(start("hr"));
      const id = view(s).kudos[0]!.id;
      s = run(s, { type: "engage-hide", id, hidden: { reason:
        "Names a customer.", by: "emp-028", on: "2026-10-27" } });
      expect(last(s)).toBe("Fatima Al Ketbi hid a recognition post. " +
        "Reason: Names a customer.");
      expect(visibleKudos(view(s).kudos, s, false).some((k) => k.id === id))
        .toBe(false);
      expect(visibleKudos(view(s).kudos, s, true).some((k) => k.id === id))
        .toBe(true);
      s = run(s, { type: "engage-unhide", id });
      expect(visibleKudos(view(s).kudos, s, false).some((k) => k.id === id))
        .toBe(true);
      expect(last(s)).toBe("Fatima Al Ketbi restored a hidden " +
        "recognition post.");
    });
});

describe("the words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("have the same keys and placeholders in both languages", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const [k, v] of Object.entries(EN)) {
      expect([k, holes(AR[k as keyof typeof AR])]).toEqual([k, holes(v)]);
      const words = v.replace(/\{\w+\}/g, "");
      if (/[a-z]/i.test(words)) expect([k, /[؀-ۿ]/.test(
        AR[k as keyof typeof AR])]).toEqual([k, true]);
    }
  });
  it("carry no amount, no 'approved' and no compliance claim", () => {
    const text = Object.values(EN).join("\n");
    expect(text).not.toMatch(/\bapprov/i);
    expect(text).not.toMatch(/keka/i);
    expect(text).not.toMatch(/\b(complies|compliant|certified)\b/i);
    expect(text).not.toMatch(/\bAED\b|\$|€|£/);
    expect(AR["bd.title"]).not.toMatch(/معتمد/);
  });
  it("fill their placeholders", () => {
    expect(sayIn("en")("res.small", { n: 5 }))
      .toBe("Not shown: fewer than 5 answers");
    expect(sayIn("ar")("res.small", { n: 5 })).toContain("5");
  });
});
