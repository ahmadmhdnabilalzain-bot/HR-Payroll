import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { AREAS_SCHED } from "../../src/insights/areas-sched";
import { loadSocial, loadWebsite } from "../../src/insights/data";
import { demoWebsite } from "../../src/insights/demoData";
import { DEMO_OWNER, type InsDraft, type InsEvent }
  from "../../src/insights/model";
import { CADENCES, DEMO_END, DEMO_FIRST, SCHED_ACTIONS, SCHED_INITIAL,
  cadenceOf, dueOn, lastRunOf, nextDueOn, nextThrough, plannedRun,
  reduceSched, whyNot, type SchedAction, type SchedDraft, type SchedSlice }
  from "../../src/insights/sched";
import { explainRows, explainThrough } from "../../src/insights/sched-explain";
import { SOURCES, sourceFor } from "../../src/insights/sources";
import { reduceIns } from "../../src/insights/state";
import { WORDS_SCHED } from "../../src/insights/words-sched";
import { WORDS } from "../../src/insights/words";

const ev = (e: SchedDraft, on = "2026-11-30"): SchedAction =>
  ({ type: "insights-sched", event: { ...e, by: "e1", on } });
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

/** What the page does: the run event, then the import event. */
function run(s: SchedSlice & { insLog: InsEvent[]; insNext: number },
  data: "website" | "social", on = "2026-11-30") {
  const plan = plannedRun(s.insLog, data);
  if (plan.why !== null) return s;
  const n = sourceFor(data).deliver(plan.through).length;
  const a = reduceSched(s, ev({ kind: "run", data, from: plan.from,
    through: plan.through, rows: n }, on));
  const imp = { kind: "import", data, origin: "demo", owner: DEMO_OWNER,
    accountType: "company", label: "demo", rows: [],
    through: plan.through } as InsDraft;
  return reduceIns(a, { type: "insights-log",
    event: { ...imp, by: "e1", on } });
}
const NO_SCHED: SchedSlice = { insSched: [], insSchedNext: 1 };
const START = { ...NO_SCHED, insLog: [] as InsEvent[], insNext: 1 };

describe("nextThrough", () => {
  it("goes 20 Sep, then a week at a time, capped at 25 Oct", () => {
    const seq: string[] = [];
    let p: string | null = null;
    for (let i = 0; i < 7; i++) {
      p = nextThrough(p);
      seq.push(p);
    }
    expect(seq).toEqual(["2026-09-20", "2026-09-27", "2026-10-04",
      "2026-10-11", "2026-10-18", "2026-10-25", "2026-10-25"]);
    expect(new Date(DEMO_FIRST).getUTCDay()).toBe(0);
    expect(DEMO_END).toBe("2026-10-25");
  });
  it("is never past the end and never goes back", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 60 }), (d) => {
      const prev = new Date(Date.UTC(2026, 8, 1 + d)).toISOString()
        .slice(0, 10);
      const n = nextThrough(prev);
      expect(n <= DEMO_END).toBe(true);
      expect(n >= (prev < DEMO_FIRST ? DEMO_FIRST
        : prev > DEMO_END ? DEMO_END : prev)).toBe(true);
    }));
  });
});

describe("dueOn and nextDueOn", () => {
  it("is never due when off, and due when never run", () => {
    expect(dueOn("off", null, "2026-11-30")).toBe(false);
    expect(dueOn("daily", null, "2026-11-30")).toBe(true);
    expect(dueOn("weekly", null, "2026-11-30")).toBe(true);
    expect(nextDueOn("off", null, "2026-11-30")).toBeNull();
    expect(nextDueOn("weekly", null, "2026-11-30")).toBe("2026-11-30");
  });
  it("counts one and seven days", () => {
    expect(dueOn("daily", "2026-11-29", "2026-11-29")).toBe(false);
    expect(dueOn("daily", "2026-11-29", "2026-11-30")).toBe(true);
    expect(dueOn("weekly", "2026-11-24", "2026-11-30")).toBe(false);
    expect(dueOn("weekly", "2026-11-23", "2026-11-30")).toBe(true);
    expect(nextDueOn("weekly", "2026-11-23", "2026-11-30"))
      .toBe("2026-11-30");
    expect(nextDueOn("daily", "2026-11-23", "2026-11-30"))
      .toBe("2026-11-24");
  });
  it("due agrees with the next due day", () => {
    fc.assert(fc.property(fc.constantFrom(...CADENCES),
      fc.integer({ min: 0, max: 20 }), (c, back) => {
        const today = "2026-11-30";
        const last = new Date(Date.UTC(2026, 10, 30 - back)).toISOString()
          .slice(0, 10);
        const nd = nextDueOn(c, last, today);
        expect(dueOn(c, last, today)).toBe(nd !== null && nd <= today);
      }));
  });
});

describe("the schedule reducer", () => {
  it("records a cadence change and refuses a repeat", () => {
    const a = reduceSched(NO_SCHED, ev({ kind: "set-cadence",
      data: "website", cadence: "weekly" }));
    expect(cadenceOf(a.insSched, "website")).toBe("weekly");
    expect(cadenceOf(a.insSched, "social")).toBe("off");
    expect(a.insSchedNext).toBe(2);
    const b = reduceSched(a, ev({ kind: "set-cadence", data: "website",
      cadence: "weekly" }));
    expect(b).toBe(a);
  });
  it("refuses a run that does not follow the last one", () => {
    const bad: SchedDraft = { kind: "run", data: "website", from: null,
      through: "2026-11-01", rows: 1 };
    expect(whyNot([], bad)).toBe("SC_BAD_THROUGH");
    expect(reduceSched(NO_SCHED, ev(bad))).toBe(NO_SCHED);
  });
  it("refuses a run when already loaded through the demo end", () => {
    const done: SchedDraft = { kind: "run", data: "website",
      from: DEMO_END, through: DEMO_END, rows: 1 };
    expect(whyNot([], done)).toBe("SC_UP_TO_DATE");
    expect(SCHED_ACTIONS).toEqual(["insights-sched"]);
  });
});

describe("a full run", () => {
  it("writes through-limited demo rows, one more week each time", () => {
    let s = run(START, "website");
    expect(plannedRun(s.insLog, "website").through).toBe("2026-09-27");
    const w1 = loadWebsite(s.insLog)!;
    expect(w1.origin).toBe("demo");
    expect(w1.rows.every((r) => r.date <= "2026-09-20")).toBe(true);
    expect(w1.rows.length).toBe(demoWebsite()
      .filter((r) => r.date <= "2026-09-20").length);
    expect(lastRunOf(s.insSched, "website")?.through).toBe("2026-09-20");
    expect(loadSocial(s.insLog)).toBeNull();
    s = run(s, "website");
    const w2 = loadWebsite(s.insLog)!;
    expect(w2.rows.length).toBeGreaterThan(w1.rows.length);
    expect(Math.max(...w2.rows.map((r) => r.date === "" ? 0
      : Date.parse(r.date)))).toBe(Date.parse("2026-09-27"));
    expect(s.insSched.length).toBe(2);
  });
  it("stops at the end and then says it is up to date", () => {
    let s = START;
    for (let i = 0; i < 8; i++) s = run(s, "social");
    expect(s.insSched.length).toBe(6);
    expect(plannedRun(s.insLog, "social").why).toBe("SC_UP_TO_DATE");
    expect(loadSocial(s.insLog)!.rows.every((r) => r.date <= DEMO_END))
      .toBe(true);
  });
  it("never replaces a CSV import", () => {
    const csv = reduceIns(START, { type: "insights-log", event: {
      kind: "import", data: "website", origin: "csv", owner: "acct",
      accountType: "company", label: "f.csv", by: "e1", on: "2026-11-30",
      rows: [{ date: "2026-11-02", source: "search", page: "/",
        visits: 2, unique: 1, device: "", country: "" }] } });
    expect(plannedRun(csv.insLog, "website").why).toBe("SC_CSV_IN_FORCE");
    expect(run(csv, "website")).toBe(csv);
  });
  it("a whole-period demo import is already up to date", () => {
    const full = reduceIns(START, { type: "insights-log", event: {
      kind: "import", data: "website", origin: "demo", owner: DEMO_OWNER,
      accountType: "company", label: "demo", rows: [], by: "e1",
      on: "2026-11-30" } });
    expect(plannedRun(full.insLog, "website").why).toBe("SC_UP_TO_DATE");
  });
});

describe("sources and explanations", () => {
  it("has two labelled demo sources that call nobody", () => {
    expect(SOURCES.map((x) => x.id)).toEqual(["demo-website",
      "demo-social"]);
    for (const x of SOURCES) {
      expect(x.demo).toBe(true);
      expect(x.deliver("2026-09-20").every((r) => r.date <= "2026-09-20"))
        .toBe(true);
    }
  });
  it("meets the explain contract", () => {
    const s = run(START, "website");
    const w = loadWebsite(s.insLog)!;
    for (const lang of ["en", "ar"] as const) {
      expect(contractProblems(explainRows("website", w.rows,
        "2026-09-20", lang))).toEqual([]);
      expect(contractProblems(explainThrough("website", s.insSched,
        "2026-09-20", lang))).toEqual([]);
      expect(contractProblems(explainThrough("social", [], null, lang)))
        .toEqual([]);
    }
  });
});

describe("the schedule words and area", () => {
  it("has en and ar for every key with the same holes", () => {
    for (const [k, [en, ar]] of Object.entries(WORDS_SCHED)) {
      expect([k, en.trim() === "" || ar.trim() === ""]).toEqual([k, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      const bare = ar.replace(/\{\w+\}/g, "").replace(/[^\p{L}]/gu, "");
      if (bare !== "") expect([k, /[؀-ۿ]/.test(ar)]).toEqual([k, true]);
      expect(k in WORDS).toBe(true);
      expect(k.startsWith("sc.")).toBe(true);
    }
    expect(Object.values(WORDS_SCHED).map(([en]) => en).join(" "))
      .not.toMatch(/approv|keka|certified|compliant/i);
  });
  it("words every refusal code", () => {
    for (const c of ["SC_NO_CHANGE", "SC_UP_TO_DATE", "SC_BAD_THROUGH",
      "SC_CSV_IN_FORCE"]) expect(`sc.why.${c}` in WORDS).toBe(true);
  });
  it("is one area for HR, the GM and managers, not for IT", () => {
    expect(AREAS_SCHED).toHaveLength(1);
    const a = AREAS_SCHED[0]!;
    expect([a.id, a.section, a.group]).toEqual(["insights.schedules",
      "reports", "insights"]);
    expect(a.roles).toEqual(["hr", "gm", "manager"]);
    expect(a.noIt).toBe(true);
    expect(a.route).toEqual({ section: "insights", rest: ["schedules"] });
    expect(a.label.en).toBe("Scheduled imports");
  });
});

describe("the seeded schedule", () => {
  it("is weekly for both kinds of data", () => {
    expect(cadenceOf(SCHED_INITIAL.insSched, "website")).toBe("weekly");
    expect(cadenceOf(SCHED_INITIAL.insSched, "social")).toBe("weekly");
    expect(SCHED_INITIAL.insSched).toHaveLength(2);
    expect(SCHED_INITIAL.insSchedNext).toBe(3);
  });
});
