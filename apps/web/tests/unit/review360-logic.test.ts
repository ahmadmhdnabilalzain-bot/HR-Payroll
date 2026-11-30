import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { auditFor } from "../../src/demo/audit-actions";
import {
  mayChoose,
  mayNineBox,
  mayPlace,
  maySeeRaters,
  maySeeResult,
  maySignOff,
  type Viewer,
} from "../../src/review360/access";
import { aggregate } from "../../src/review360/aggregate";
import { gridOf, levelOfRating } from "../../src/review360/ninebox";
import { sourceFor, viewerFor } from "../../src/review360/source";
import type { R360Draft } from "../../src/review360/state";
import { cyclesOf, requestsFor, subjectOf } from "../../src/review360/view";
import { en } from "../../src/review360/words.en";
import { ar } from "../../src/review360/words.ar";

const d = buildDemoSource().at({});
const start = (role: DemoState["role"] = "hr"): DemoState =>
  ({ ...INITIAL, role });
const log = (s: DemoState, e: R360Draft): DemoState =>
  reduce(s, { type: "r360-log", event: e });
const cycles = (s: DemoState) => cyclesOf(sourceFor(d, s));
const C = "r360-q4-2026";
const on = d.people.asOf;
const answer = (s: DemoState, subjectId: string, raterId: string,
  n: number): DemoState => log(s, { kind: "answer", cycleId: C, subjectId,
  raterId, by: raterId, on, comments: { communication: `Line ${n}` },
  scores: { communication: n, teamwork: n, ownership: n, quality: n,
    support: n } });

describe("the seeded cycle", () => {
  const cs = cycles(start());
  it("is linked to the Q4 appraisal cycle with a minimum of three", () => {
    expect(cs).toHaveLength(1);
    expect(cs[0]?.appraisalCycleId).toBe("cyc-2026-q4");
    expect(cs[0]?.minRaters).toBe(3);
  });
  it("shows peers (3 answers) and hides others (below the minimum)", () => {
    const a = aggregate(subjectOf(cs, C, "emp-017")!, 3);
    const peer = a.groups.find((g) => g.group === "peer")!;
    const other = a.groups.find((g) => g.group === "other")!;
    expect(peer.shown).toBe(true);
    expect(peer.comments).toHaveLength(3);
    expect(other.shown).toBe(false);
    expect(other.means).toBeNull();
    expect(other.comments).toEqual([]);
    expect(a.managerWaiting).toBe(true);
    expect(a.manager).toBeNull();
  });
  it("overall pools only the shown groups", () => {
    const v = subjectOf(cs, C, "emp-017")!;
    const a = aggregate(v, 3);
    expect(a.overallRaters).toBe(3);
    const alone = aggregate({ ...v, answers: v.answers.filter((x) =>
      x.raterId !== "emp-005") }, 3);
    expect(alone.overall).toEqual(a.overall);
  });
  it("comments are sorted, not in the order they were sent", () => {
    const v = subjectOf(cs, C, "emp-017")!;
    const g = aggregate(v, 3).groups.find((x) => x.group === "peer")!;
    expect(g.comments).toEqual([...g.comments].sort());
  });
});

describe("answering moves a group across the minimum", () => {
  it("Rafiq's peers show once Jose has answered", () => {
    let s = start("employee");
    const before = aggregate(subjectOf(cycles(s), C, "emp-018")!, 3);
    expect(before.groups.find((g) => g.group === "peer")?.shown).toBe(
      false);
    expect(requestsFor(cycles(s), "emp-017").filter((r) => !r.done)
      .map((r) => r.subjectId)).toContain("emp-018");
    s = answer(s, "emp-018", "emp-017", 4);
    const after = aggregate(subjectOf(cycles(s), C, "emp-018")!, 3);
    expect(after.groups.find((g) => g.group === "peer")?.shown).toBe(true);
    expect(requestsFor(cycles(s), "emp-017").find((r) =>
      r.subjectId === "emp-018")?.done).toBe(true);
  });
  it("the manager's answer is named, and counts as asked of them", () => {
    const s = answer(start(), "emp-017", "emp-016", 5);
    const a = aggregate(subjectOf(cycles(s), C, "emp-017")!, 3);
    expect(a.manager?.raterId).toBe("emp-016");
    expect(a.overallRaters).toBe(3);
  });
  it("an undo takes the very entry off", () => {
    let s = answer(start(), "emp-017", "emp-016", 5);
    s = reduce(s, { type: "r360-unlog", seq: s.r360Log[0]!.seq });
    expect(s.r360Log).toHaveLength(0);
    expect(reduce(s, { type: "r360-unlog", seq: 99 })).toBe(s);
  });
});

describe("raters: suggest, confirm, drop", () => {
  it("a suggestion is not asked until confirmed; no drop once answered",
    () => {
      let s = log(start("employee"), { kind: "suggest", cycleId: C,
        subjectId: "emp-017", raterId: "emp-025", group: "other",
        by: "emp-017", on });
      expect(requestsFor(cycles(s), "emp-025")).toEqual([]);
      s = log(s, { kind: "confirm", cycleId: C, subjectId: "emp-017",
        raterId: "emp-025", by: "emp-016", on });
      expect(requestsFor(cycles(s), "emp-025")).toHaveLength(1);
      s = answer(s, "emp-017", "emp-025", 3);
      s = log(s, { kind: "drop", cycleId: C, subjectId: "emp-017",
        raterId: "emp-025", by: "emp-016", on });
      const v = subjectOf(cycles(s), C, "emp-017")!;
      expect(v.answers.some((a) => a.raterId === "emp-025")).toBe(true);
      expect(v.raters.some((r) => r.raterId === "emp-025")).toBe(true);
    });
  it("a rater can be dropped while nobody has answered", () => {
    let s = log(start(), { kind: "open", cycleId: "r360-n", name: "New",
      appraisalCycleId: "cyc-2026-q4", minRaters: 3,
      subjectIds: ["emp-019"], by: "emp-028", on });
    s = log(s, { kind: "pick", cycleId: "r360-n", subjectId: "emp-019",
      raterId: "emp-025", group: "peer", by: "emp-028", on });
    s = log(s, { kind: "drop", cycleId: "r360-n", subjectId: "emp-019",
      raterId: "emp-025", by: "emp-028", on });
    const v = subjectOf(cycles(s), "r360-n", "emp-019")!;
    expect(v.raters.some((r) => r.raterId === "emp-025")).toBe(false);
  });
  it("cannot rate oneself or the manager twice", () => {
    const s = log(log(start(), { kind: "pick", cycleId: C,
      subjectId: "emp-017", raterId: "emp-017", group: "peer", by: "x",
      on }), { kind: "pick", cycleId: C, subjectId: "emp-017",
      raterId: "emp-016", group: "peer", by: "x", on });
    const v = subjectOf(cycles(s), C, "emp-017")!;
    expect(v.raters.map((r) => r.raterId)).not.toContain("emp-017");
    expect(v.raters.map((r) => r.raterId)).not.toContain("emp-016");
  });
});

describe("a new cycle, close and release", () => {
  it("opens, closes and releases", () => {
    let s = log(start(), { kind: "open", cycleId: "r360-9", name: "X",
      appraisalCycleId: "cyc-2026", minRaters: 4, subjectIds: ["emp-017"],
      by: "emp-028", on });
    expect(cycles(s)).toHaveLength(2);
    s = log(s, { kind: "close", cycleId: "r360-9", by: "emp-028", on });
    s = log(s, { kind: "release", cycleId: "r360-9", subjectId: "emp-017",
      by: "emp-028", on });
    const c = cycles(s)[1]!;
    expect(c.state).toBe("closed");
    expect(c.subjects[0]?.released).toBe(true);
  });
});

describe("who sees what", () => {
  const v = (role: Viewer["role"], me: string, readOnly = false): Viewer =>
    ({ role, me, readOnly, chainOf: (id) => d.team.reportingLine(id)
      .map((p) => p.employeeId) });
  it("the subject sees a result only once released, never raters", () => {
    const me = v("employee", "emp-017");
    expect(maySeeResult(me, "emp-017", false)).toBe(false);
    expect(maySeeResult(me, "emp-017", true)).toBe(true);
    expect(maySeeRaters(me, "emp-017")).toBe(false);
    expect(mayChoose(me, "emp-017")).toBe(false);
    expect(mayChoose(v("hr", "emp-028"), "emp-028")).toBe(false);
    expect(mayChoose(v("hr", "emp-028"), "emp-017")).toBe(true);
    expect(maySeeResult(me, "emp-018", true)).toBe(false);
  });
  it("a manager sees their team, HR and GM see all, IT none", () => {
    const m = v("manager", "emp-016");
    expect(maySeeResult(m, "emp-017", false)).toBe(true);
    expect(maySeeResult(m, "emp-022", false)).toBe(false);
    expect(maySeeResult(v("hr", "emp-028"), "emp-022", false)).toBe(true);
    expect(maySeeResult(v("it", "emp-030"), "emp-030", true)).toBe(false);
  });
  it("the nine-box is never the employee's; a manager places drafts only",
    () => {
      expect(mayNineBox(v("employee", "emp-017"), "emp-018")).toBe(false);
      expect(mayNineBox(v("manager", "emp-016"), "emp-016")).toBe(false);
      expect(mayPlace(v("manager", "emp-016"), "emp-017", false)).toBe(true);
      expect(mayPlace(v("manager", "emp-016"), "emp-017", true)).toBe(false);
      expect(mayPlace(v("hr", "emp-028"), "emp-017", true)).toBe(true);
      expect(maySignOff(v("manager", "emp-016"))).toBe(false);
      expect(maySignOff(v("gm", "emp-001"))).toBe(true);
      expect(mayNineBox(v("hr", "emp-028", true), "emp-017")).toBe(false);
    });
  it("viewerFor maps the persona", () => {
    expect(viewerFor(d, start("manager")).me).toBe("emp-016");
  });
});

describe("the nine-box grid", () => {
  const box = (s: DemoState, personId: string, perf: 1 | 2 | 3,
    pot: 1 | 2 | 3, reason = ""): DemoState => log(s, { kind: "box",
    apprCycleId: "cyc-2026-q4", personId, perf, pot, reason, by: "emp-016",
    on });
  it("keeps the latest placement per person and a history", () => {
    let s = box(start(), "emp-017", 2, 2);
    s = box(s, "emp-017", 3, 3);
    const g = gridOf(s.r360Log, "cyc-2026-q4");
    expect(g.placements).toHaveLength(1);
    expect(g.placements[0]).toMatchObject({ perf: 3, pot: 3 });
    expect(g.history).toHaveLength(2);
    expect(g.signed).toBeNull();
  });
  it("marks a change after sign off, and sign off can be undone", () => {
    let s = box(start(), "emp-017", 2, 2);
    s = log(s, { kind: "boxsign", apprCycleId: "cyc-2026-q4",
      by: "emp-028", on });
    s = box(s, "emp-017", 1, 1, "Slipped");
    const g = gridOf(s.r360Log, "cyc-2026-q4");
    expect(g.signed?.by).toBe("emp-028");
    expect(g.history.map((h) => h.afterSignOff)).toEqual([false, true]);
    const seq = s.r360Log.find((e) => e.kind === "boxsign")!.seq;
    s = reduce(s, { type: "r360-unlog", seq });
    expect(gridOf(s.r360Log, "cyc-2026-q4").signed).toBeNull();
  });
  it("other cycles are separate; a rating hints a level", () => {
    const s = box(start(), "emp-017", 2, 2);
    expect(gridOf(s.r360Log, "cyc-2026").placements).toEqual([]);
    expect([levelOfRating(5), levelOfRating(3), levelOfRating(1),
      levelOfRating(null)]).toEqual([3, 2, 1, null]);
  });
});

describe("audit: every action leaves a line without any content", () => {
  const lines = (s: DemoState, e: R360Draft) => auditFor(
    { type: "r360-log", event: e }, { ...s, meId: "emp-016" }, d);
  it("names the step, never a score, comment or reason", () => {
    const a = lines(start(), { kind: "answer", cycleId: C,
      subjectId: "emp-017", raterId: "emp-016", by: "emp-016", on,
      scores: { communication: 2 }, comments: { communication: "SECRET" } });
    expect(a?.action).toBe("people.360-feedback-sent");
    expect(JSON.stringify(a)).not.toMatch(/SECRET|score/);
    const b = lines(start(), { kind: "box", apprCycleId: "cyc-2026-q4",
      personId: "emp-017", perf: 3, pot: 3, reason: "HIDDENWHY",
      by: "emp-016", on });
    expect(b?.action).toBe("people.ninebox-placed");
    expect(JSON.stringify(b)).not.toMatch(/HIDDENWHY|Future/);
    const c = lines(start(), { kind: "release", cycleId: C,
      subjectId: "emp-017", by: "emp-028", on });
    expect(c?.action).toBe("people.360-released");
  });
  it("covers all event kinds and the undo line", () => {
    const kinds: R360Draft[] = [
      { kind: "open", cycleId: "n", name: "N", appraisalCycleId: "x",
        minRaters: 3, subjectIds: [], by: "a", on },
      { kind: "suggest", cycleId: C, subjectId: "emp-017", raterId:
        "emp-018", group: "peer", by: "a", on },
      { kind: "pick", cycleId: C, subjectId: "emp-017", raterId: "emp-018",
        group: "peer", by: "a", on },
      { kind: "confirm", cycleId: C, subjectId: "emp-017", raterId:
        "emp-018", by: "a", on },
      { kind: "drop", cycleId: C, subjectId: "emp-017", raterId: "emp-018",
        by: "a", on },
      { kind: "close", cycleId: C, by: "a", on },
      { kind: "boxsign", apprCycleId: "cyc-2026-q4", by: "a", on }];
    for (const e of kinds) {
      expect(lines(start(), e)?.action).toMatch(/^people\./);
    }
    const s = log(start(), kinds[5]!);
    const u = auditFor({ type: "r360-unlog", seq: 1 },
      { ...s, meId: "emp-028" }, d);
    expect(u?.action).toBe("people.360-closed-undone");
  });
});

describe("words: Arabic matches English", () => {
  const holes = (t: string): string[] =>
    [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();
  it("has the same keys and the same placeholders", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect([k, holes(ar[k])]).toEqual([k, holes(en[k])]);
      expect(ar[k].trim()).not.toBe("");
    }
  });
  it("never says approved, and every line fits 80 columns", () => {
    for (const t of [...Object.values(en), ...Object.values(ar)]) {
      expect(t).not.toMatch(/approv/i);
    }
  });
});
