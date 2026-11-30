import { describe, expect, it } from "vitest";
import { dupDoc } from "../../src/desk/dupwork/doc";
import { demoTracker } from "../../src/desk/dupwork/demo-adapter";
import { bookedIds, clampPct, DEFAULT_PCT, IDEA, mayOpen, meets,
  MIN_SHARED, picture, scoreOf, settingOf, talkTask, tokens }
  from "../../src/desk/dupwork/model";
import { ownTasks } from "../../src/desk/dupwork/own-adapter";
import { ITEM_KEYS, type WorkTrackerPort }
  from "../../src/desk/dupwork/port";
import { AR, EN, sayIn } from "../../src/desk/dupwork/words";
import { resolveItem } from "../../src/item/resolve";
import { ctx, d, log, start, t } from "../helpers/desk";

const asOf = d.people.asOf;
const demo = demoTracker(asOf);
const pic = (s = start("hr"), port: WorkTrackerPort = demo) =>
  picture(ctx(s), s, port);

describe("the duplicate-work radar: the rule", () => {
  it("normalises titles: lower case, stop words out, once, sorted", () => {
    expect(tokens("Update the Vendor onboarding, vendor CHECKLIST for Q4"))
      .toEqual(["checklist", "onboarding", "q4", "update", "vendor"]);
    expect(tokens("A to be of")).toEqual([]);
  });
  it("scores shared words over all words, as whole percent", () => {
    const a = scoreOf("Prepare quarterly access review report",
      "Quarterly access review report for audit");
    expect(a.shared).toEqual(["access", "quarterly", "report", "review"]);
    expect([a.union, a.pct]).toEqual([6, 67]);
    expect(scoreOf("Update vendor onboarding checklist",
      "Vendor onboarding checklist update").pct).toBe(100);
    expect(scoreOf("", "").pct).toBe(0);
  });
  it("meets the setting with whole numbers and a two-word floor", () => {
    const s = scoreOf("Renew office lease documents",
      "Review lease renewal documents");
    expect([s.shared.length, s.union, s.pct]).toEqual([2, 6, 33]);
    expect(meets(s, 34)).toBe(false);
    expect(meets(s, 33)).toBe(true);
    const one = scoreOf("Plan branch rota", "Order branch stationery");
    expect(one.shared.length).toBeLessThan(MIN_SHARED);
    expect(meets(one, 10)).toBe(false);
  });
});

describe("the duplicate-work radar: the picture", () => {
  it("lists two cross-team pairs at the starting setting", () => {
    const p = pic();
    expect(settingOf(start("hr")).pct).toBe(DEFAULT_PCT);
    expect(p.pairs.map((x) => [x.ref, x.score.pct])).toEqual([
      ["t1-01_t2-01", 100], ["t1-02_t2-02", 67]]);
    expect(p.pairs.every((x) => x.a.team !== x.b.team)).toBe(true);
    expect(p.pairs.every((x) => x.state === "to-look-at")).toBe(true);
  });
  it("leaves done items and same-team items out", () => {
    const p = pic();
    expect(p.returned).toBe(12);
    expect(p.considered).toBe(11);
    const ids = new Set(p.pairs.flatMap((x) => [x.a.id, x.b.id]));
    expect(ids.has("t2-06")).toBe(false);
    expect(ids.has("t2-05")).toBe(false);
    expect(p.teams).toBe(6);
  });
  it("follows the company's setting, the latest entry winning", () => {
    let s = log(start("hr"), { idea: IDEA, kind: "dup-setting",
      ref: "setting", data: { pct: 30 } });
    expect(pic(s).pairs.map((x) => x.ref)).toContain("t1-03_t2-03");
    expect(pic(s).entered).toBe(true);
    s = log(s, { idea: IDEA, kind: "dup-setting", ref: "setting",
      data: { pct: 90 } });
    expect(pic(s).pairs.map((x) => x.ref)).toEqual(["t1-01_t2-01"]);
    expect(clampPct(5000)).toBe(100);
    expect(clampPct(-3)).toBe(10);
    expect(clampPct(Number.NaN)).toBe(DEFAULT_PCT);
  });
  it("marks not a duplicate, or books a talk, and the log decides", () => {
    let s = log(start("hr"), { idea: IDEA, kind: "dup-not",
      ref: "t1-01_t2-01" });
    s = log(s, { idea: IDEA, kind: "dup-talk", ref: "t1-02_t2-02",
      data: { taskId: "task-new-1" } });
    const p = pic(s);
    expect(p.pairs.find((x) => x.ref === "t1-01_t2-01")!.state)
      .toBe("not-dup");
    const talk = p.pairs.find((x) => x.ref === "t1-02_t2-02")!;
    expect([talk.state, talk.taskId]).toEqual(["talk", "task-new-1"]);
    expect([...bookedIds(s)]).toEqual(["task-new-1"]);
  });
  it("the talk task names teams and words, never a person", () => {
    const x = pic().pairs[0]!;
    const task = talkTask(x, asOf, sayIn("en"));
    expect(task.title).toBe("Talk across teams: Finance and Operations");
    expect(task.note).toContain("This is a question, not a finding.");
    expect(task.note).toContain("onboarding");
  });
});

describe("the port", () => {
  it("any adapter can be swapped in, and the model reads only it", () => {
    const other: WorkTrackerPort = {
      adapter: { id: "other", demo: false, asOf },
      label: { en: "Other", ar: "آخر" },
      items: () => [
        { id: "x1", tracker: "T", team: "Sales", created: "2026-10-01",
          status: "open", title: "Refresh pricing deck" },
        { id: "x2", tracker: "T", team: "Marketing", created: "2026-10-02",
          status: "doing", title: "Pricing deck refresh" },
        { id: "x3", tracker: "T", team: "Marketing", created: "2027-01-01",
          status: "open", title: "Pricing deck refresh again" }] };
    const p = pic(start("hr"), other);
    expect(p.pairs.map((x) => x.ref)).toEqual(["x1_x2"]);
    expect(p.adapterId).toBe("other");
    expect(p.demo).toBe(false);
  });
  it("the demo adapter is labelled and returns only contract keys", () => {
    expect(demo.adapter.demo).toBe(true);
    expect(demo.label.en).toMatch(/^Demo adapter/);
    for (const x of demo.items()) {
      expect(Object.keys(x).sort()).toEqual([...ITEM_KEYS].sort());
    }
  });
  it("the own-tasks adapter gives team labels and no person", () => {
    const s = start("hr");
    const own = ownTasks(ctx(s), t, new Set());
    expect(own.label.en).toBe("This app's tasks");
    expect(own.adapter.demo).toBe(false);
    const items = own.items();
    expect(items.length).toBeGreaterThan(0);
    const names = d.people.people().map((x) => x.name.en);
    for (const x of items) {
      expect(Object.keys(x).sort()).toEqual([...ITEM_KEYS].sort());
      expect(x.team).not.toBe("");
      expect(names.includes(x.team)).toBe(false);
      expect(x.created).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    const skip = new Set([items[0]!.id]);
    expect(ownTasks(ctx(s), t, skip).items().length)
      .toBe(items.length - 1);
    expect(() => picture(ctx(s), s, own)).not.toThrow();
  });
});

describe("seats, files, words", () => {
  it("only HR and the General manager open it; no one else", () => {
    for (const r of ["hr", "gm"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(true);
    }
    for (const r of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
    }
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("a pair is an item page for the office seats only", () => {
    const ok = resolveItem({ d, s: start("hr"), time: t }, "desk",
      "dup-work.t1-01_t2-01");
    if (ok.status !== "ok") throw new Error("not ok");
    expect(ok.model.title).toBe("Finance and Operations: similar titles");
    expect(ok.model.pay).toBe(false);
    expect(resolveItem({ d, s: start("it"), time: t }, "desk",
      "dup-work.t1-01_t2-01").status).not.toBe("ok");
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "dup-work.nope").status).toBe("missing");
  });
  it("the file lists pairs by team and title, no amounts", () => {
    const doc = dupDoc(pic(), demo.label.en, asOf);
    expect(JSON.stringify(doc)).not.toMatch(/fils|AED/);
    expect(doc.sections[0]!.table!.rows.length).toBe(2);
  });
  it("every English word has an Arabic one, same placeholders", () => {
    const ph = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort()
      .join();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(ph(AR[k]!), k).toBe(ph(EN[k]!));
      expect(/approved/i.test(EN[k]! + AR[k]!), k).toBe(false);
    }
  });
});
