import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { addDays, completeWeeks, evaluate, evaluateAll, explainAlert,
  figureOf, isCurrent, watchText } from "../../src/insights/alerts-calc";
import { loadSocial, loadWebsite } from "../../src/insights/data";
import { alertNotes } from "../../src/insights/alerts-notes";
import { AREAS_RULES } from "../../src/insights/areas-rules";
import { INS_INITIAL, type InsEvent, type SocRow, type WebRow }
  from "../../src/insights/model";
import { MAX_RULES, RULES_INITIAL, reduceRules, rulesOf, whyNot, WHYS,
  type Rule, type RuleDraft, type RuleFields } from "../../src/insights/rules";
import { rulesAudit } from "../../src/insights/rules-audit";
import { can } from "../../src/insights/seats";
import { WORDS, say, type WordKey } from "../../src/insights/words";
import { WORDS_RULES } from "../../src/insights/words-rules";

const d = buildDemoSource().at({});
const AS_OF = d.payCalendar().asOf;
const M1 = "2026-09-07";
const M2 = addDays(M1, 7);
const M3 = addDays(M2, 7);
const M4 = addDays(M3, 7);

const webWeek = (monday: string, visits: number, conv = 0): WebRow[] => [
  { date: monday, source: "direct", page: "/", visits, unique: visits,
    device: "", country: "", conversions: conv },
  { date: addDays(monday, 6), source: "direct", page: "/", visits: 0,
    unique: 0, device: "", country: "" }];
const socWeek = (monday: string, reach: number, eng: number,
  spendFils: number | null = null, followers: number | null = null)
  : SocRow[] => [
  { date: monday, platform: "x", followers, posts: 2, reach,
    engagements: eng, post: "", spendFils },
  { date: addDays(monday, 6), platform: "x", followers, posts: 0,
    reach: 0, engagements: 0, post: "", spendFils: null }];

const base: RuleFields = { name: "R", data: "website", metric: "visits",
  compare: "below", threshold: 100, window: "week", notify: ["hr"] };
const rule = (over: Partial<RuleFields> & { seq?: number } = {}): Rule =>
  ({ ...base, seq: 1, enabled: true, by: "p", on: AS_OF, ...over });

describe("weeks", () => {
  it("counts only complete Monday to Sunday weeks in the data", () => {
    expect(completeWeeks([])).toEqual([]);
    expect(completeWeeks(["2026-09-09", "2026-09-20"])).toEqual([M2]);
    expect(completeWeeks([M1, addDays(M1, 5)])).toEqual([]);
    expect(completeWeeks([M1, addDays(M3, 6)])).toEqual([M1, M2, M3]);
  });
});

describe("evaluation, each compare mode", () => {
  const web = [...webWeek(M1, 1000), ...webWeek(M2, 800),
    ...webWeek(M3, 1000), ...webWeek(M4, 1200)];
  it("below is strict: equal to the threshold does not cross", () => {
    const at = (t: number) => evaluate([rule({ threshold: t })],
      webWeek(M1, 100), []);
    expect(at(100)).toEqual([]);
    expect(at(101)).toHaveLength(1);
  });
  it("above is strict: equal to the threshold does not cross", () => {
    const at = (t: number) => evaluate([rule({ compare: "above",
      threshold: t })], webWeek(M1, 100), []);
    expect(at(100)).toEqual([]);
    expect(at(99)).toHaveLength(1);
    expect(at(99)[0]).toEqual({ ruleSeq: 1, weekStart: M1, value: 100,
      compared: null, threshold: 99 });
  });
  it("fallsByPct crosses at exactly the percent or more", () => {
    const r = rule({ compare: "fallsByPct", threshold: 20 });
    const out = evaluate([r], web, []);
    expect(out).toEqual([{ ruleSeq: 1, weekStart: M2, value: 800,
      compared: 1000, threshold: 20 }]);
    expect(evaluate([rule({ compare: "fallsByPct", threshold: 21 })],
      web, [])).toEqual([]);
  });
  it("risesByPct crosses at exactly the percent or more", () => {
    const out = evaluate([rule({ compare: "risesByPct", threshold: 25 })],
      web, []);
    expect(out.map((f) => f.weekStart)).toEqual([M3]);
    expect(evaluate([rule({ compare: "risesByPct", threshold: 20 })],
      web, []).map((f) => f.weekStart)).toEqual([M3, M4]);
    expect(evaluate([rule({ compare: "risesByPct", threshold: 26 })],
      web, [])).toEqual([]);
  });
  it("applications, unique and the social figures", () => {
    expect(figureOf("applications", webWeek(M1, 10, 3), [])).toBe(3);
    expect(figureOf("unique", webWeek(M1, 10), [])).toBe(10);
    const s = socWeek(M1, 8000, 160, 5000, 900);
    expect(figureOf("reach", [], s)).toBe(8000);
    expect(figureOf("engagements", [], s)).toBe(160);
    expect(figureOf("posts", [], s)).toBe(2);
    expect(figureOf("spend", [], s)).toBe(5000);
    expect(figureOf("followers", [], s)).toBe(900);
    expect(figureOf("rate", [], s)).toBe(200);
  });
  it("rate is in basis points and equal does not cross", () => {
    const s = socWeek(M1, 8000, 160);
    const at = (t: number) => evaluate([rule({ data: "social",
      metric: "rate", threshold: t })], [], s);
    expect(at(200)).toEqual([]);
    expect(at(201)).toHaveLength(1);
  });
  it("a disabled rule never fires", () => {
    expect(evaluate([rule({ threshold: 5000 }), { ...rule({ seq: 2,
      threshold: 5000 }), enabled: false }], webWeek(M1, 1), [])
      .map((f) => f.ruleSeq)).toEqual([1]);
  });
});

describe("zero previous week and empty data", () => {
  it("a change on a zero week is not computed, never divided", () => {
    const web = [...webWeek(M1, 0), ...webWeek(M2, 500)];
    const r = rule({ compare: "risesByPct", threshold: 10 });
    const ev = evaluateAll([r], web, []);
    expect(ev.fired).toEqual([]);
    expect(ev.notComputed).toEqual([
      { ruleSeq: 1, weekStart: M1 }, { ruleSeq: 1, weekStart: M2 }]);
  });
  it("a rate with no reach is not computed", () => {
    const ev = evaluateAll([rule({ data: "social", metric: "rate" })],
      [], socWeek(M1, 0, 0));
    expect(ev.fired).toEqual([]);
    expect(ev.notComputed).toHaveLength(1);
  });
  it("empty data gives nothing and no last week", () => {
    const ev = evaluateAll([rule()], [], []);
    expect(ev).toEqual({ fired: [], notComputed: [],
      lastWeek: { website: null, social: null } });
  });
  it("never produces NaN or Infinity", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 5000 }),
      fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 1, max: 100 }),
      (a, b, t) => {
        const out = evaluate([rule({ compare: "fallsByPct",
          threshold: t })], [...webWeek(M1, a), ...webWeek(M2, b)], []);
        for (const f of out) {
          expect(Number.isFinite(f.value)).toBe(true);
          expect(f.compared === null || f.compared > 0).toBe(true);
          expect((f.compared! - f.value) * 100)
            .toBeGreaterThanOrEqual(t * f.compared!);
        }
      }));
  });
});

const hr = { role: "hr" as Role, readOnly: false };
const draft = (over: Partial<RuleFields> = {}): RuleDraft =>
  ({ kind: "add", ...base, ...over });
const ev = (e: RuleDraft) => ({ ...e, by: "p", on: AS_OF });
/** An explicit empty start: no seeded log, rules or views. */
const st = (role: Role, over: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, readOnly: false, insLog: [], insNext: 1,
    insRules: [], insRulesNext: 1, ...over });
const run = (s: DemoState, e: RuleDraft): DemoState =>
  reduceRules(s, { type: "insights-rules", event: ev(e) }) as DemoState;

describe("the reducer and its guards", () => {
  it("adds, edits, toggles and deletes, append only", () => {
    let s = run(st("hr"), draft({ name: "  First  " }));
    expect(s.insRules).toHaveLength(1);
    expect(s.insRulesNext).toBe(2);
    expect(rulesOf(s.insRules)[0]?.name).toBe("First");
    s = run(s, { kind: "edit", rule: 1, ...base, name: "Renamed",
      threshold: 5 });
    s = run(s, { kind: "toggle", rule: 1, enabled: false });
    expect(rulesOf(s.insRules)[0]).toMatchObject({ name: "Renamed",
      threshold: 5, enabled: false });
    s = run(s, { kind: "delete", rule: 1 });
    expect(rulesOf(s.insRules)).toEqual([]);
    expect(s.insRules).toHaveLength(4);
  });
  it("refuses with a stable code and returns the state unchanged", () => {
    const s = st("hr");
    const cases: [Partial<RuleFields>, string][] = [
      [{ name: "  " }, "INS_RULE_NAME_EMPTY"],
      [{ name: "x".repeat(61) }, "INS_RULE_NAME_LONG"],
      [{ metric: "reach" }, "INS_RULE_METRIC"],
      [{ data: "social", metric: "visits" }, "INS_RULE_METRIC"],
      [{ threshold: -1 }, "INS_RULE_THRESHOLD"],
      [{ threshold: 1.5 }, "INS_RULE_THRESHOLD"],
      [{ compare: "fallsByPct", threshold: 0 }, "INS_RULE_THRESHOLD"],
      [{ compare: "fallsByPct", threshold: 101 }, "INS_RULE_THRESHOLD"],
      [{ data: "social", metric: "rate", threshold: 10001 },
        "INS_RULE_THRESHOLD"],
      [{ notify: [] }, "INS_RULE_NOTIFY_EMPTY"],
      [{ notify: ["it" as never] }, "INS_RULE_NOTIFY_SEAT"],
      [{ notify: ["employee" as never] }, "INS_RULE_NOTIFY_SEAT"],
      [{ compare: "sideways" as never }, "INS_RULE_COMPARE"],
    ];
    for (const [over, code] of cases) {
      expect([code, whyNot(s.insRules, draft(over), s)]).toEqual([code,
        code]);
      expect(run(s, draft(over))).toBe(s);
    }
    expect(WHYS.length).toBeGreaterThanOrEqual(12);
  });
  it("allows at most 20 rules", () => {
    let s = st("hr");
    for (let i = 0; i < MAX_RULES; i += 1) s = run(s, draft());
    expect(rulesOf(s.insRules)).toHaveLength(MAX_RULES);
    expect(whyNot(s.insRules, draft(), s)).toBe("INS_RULE_MAX");
    expect(run(s, draft())).toBe(s);
  });
  it("only seats that can manage alerts may (and not read-only)", () => {
    for (const role of ["employee", "it"] as Role[]) {
      const s = st(role);
      expect(can(s, "alerts")).toBe(false);
      expect(run(s, draft())).toBe(s);
    }
    const ro = st("hr", { readOnly: true });
    expect(whyNot([], draft(), ro)).toBe("INS_RULE_SEAT");
    expect(run(ro, draft())).toBe(ro);
  });
  it("a rule on spend needs a seat that can see spend", () => {
    const spend = draft({ data: "social", metric: "spend" });
    for (const role of ["hr", "gm"] as Role[]) {
      const s = st(role);
      expect(whyNot([], spend, s) === null).toBe(can(s, "spend"));
    }
    const nobody = { role: "manager" as Role, readOnly: false };
    if (!can(nobody, "spend")) {
      expect(whyNot([], spend, nobody)).not.toBeNull();
    }
  });
  it("unknown, deleted and repeated steps are refused", () => {
    const s = st("hr");
    expect(whyNot(s.insRules, { kind: "toggle", rule: 9, enabled: false },
      s)).toBe("INS_RULE_UNKNOWN");
    const a = run(s, draft());
    expect(whyNot(a.insRules, { kind: "toggle", rule: 1, enabled: true },
      a)).toBe("INS_RULE_SAME");
    const gone = run(a, { kind: "delete", rule: 1 });
    expect(whyNot(gone.insRules, { kind: "delete", rule: 1 }, gone))
      .toBe("INS_RULE_UNKNOWN");
  });
  it("writes an audit line for each step, none for a refused one", () => {
    const make = (action: string, area: string, subject: unknown,
      summary: string) => ({ action, area, subject, summary });
    const s = st("hr");
    const c = { s, d, make, who: "Someone" } as never;
    const add = rulesAudit({ type: "insights-rules", event: ev(draft()) },
      c) as unknown as { summary: string };
    expect(add.summary).toMatch(/added the alert rule "R"/);
    expect(rulesAudit({ type: "insights-rules",
      event: ev(draft({ name: "" })) }, c)).toBeNull();
    const a = run(s, draft());
    const c2 = { ...(c as object), s: a } as never;
    for (const e of [{ kind: "toggle", rule: 1, enabled: false },
      { kind: "delete", rule: 1 },
      { kind: "edit", rule: 1, ...base }] as RuleDraft[]) {
      expect(rulesAudit({ type: "insights-rules", event: ev(e) }, c2))
        .not.toBeNull();
    }
  });
});

const imp = (data: "website" | "social", seq: number): InsEvent =>
  ({ kind: "import", data, origin: "demo", owner: "o", accountType:
    "company", label: "demo", rows: [], seq, by: "p", on: AS_OF }) as
    InsEvent;

describe("the inbox rows", () => {
  const rules = (): DemoState => {
    let s = st("hr", { insLog: [imp("website", 1), imp("social", 2)] });
    s = run(s, draft({ notify: ["hr"] }));
    s = run(s, draft({ name: "Both", metric: "unique",
      threshold: 999999999, notify: ["hr", "gm", "manager"] }));
    return s;
  };
  it("gives none when there are no rules (the default)", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as Role[]) {
      expect(alertNotes(d, st(role))).toEqual([]);
      expect(alertNotes(d, st(role, { insLog: [imp("website", 1)] })))
        .toEqual([]);
    }
  });
  it("gives rows only to notified seats that can see the data", () => {
    const base = rules();
    const rowsFor = (role: Role) => alertNotes(d, { ...base, role });
    expect(rowsFor("employee")).toEqual([]);
    expect(rowsFor("it")).toEqual([]);
    const hrRows = rowsFor("hr");
    expect(hrRows.length).toBeGreaterThan(0);
    const gm = rowsFor("gm");
    expect(gm.map((r) => r.id)).toEqual(hrRows.filter((r) =>
      r.id.startsWith("insights:2:")).map((r) => r.id));
    expect(rowsFor("manager").length).toBe(can({ ...base, role: "manager" },
      "website") ? gm.length : 0);
  });
  it("has stable unique ids, English and Arabic, no personal data", () => {
    const rows = alertNotes(d, rules());
    const ids = rows.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of rows) {
      expect(r.id).toMatch(/^insights:\d+:\d{4}-\d{2}-\d{2}$/);
      expect(r.href).toBe("#/insights/alerts");
      expect(r.target).toBe("#/insights/alerts");
      expect(r.level).toBe("info");
      expect(r.read).toBe(false);
      expect(r.createdOn.iso <= AS_OF).toBe(true);
      expect(/[؀-ۿ]/.test(r.ar?.title ?? "")).toBe(true);
      expect(r.body).not.toMatch(/AED|@|\d{7,}/);
    }
  });
  it("ignores a disabled rule and the unseen kind of data", () => {
    let s = rules();
    s = run(s, { kind: "toggle", rule: 1, enabled: false });
    s = run(s, { kind: "toggle", rule: 2, enabled: false });
    expect(alertNotes(d, s)).toEqual([]);
    const none = { ...rules(), insLog: [] as InsEvent[] };
    expect(alertNotes(d, none)).toEqual([]);
  });
});

describe("words, area and explain", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has English and Arabic with matching holes, prefixed al.", () => {
    for (const [k, [en, ar]] of Object.entries(WORDS_RULES)) {
      expect(k.startsWith("al.")).toBe(true);
      expect([k, en.trim() === ""]).toEqual([k, false]);
      expect([k, /[؀-ۿ]/.test(ar)]).toEqual([k, true]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect(k in WORDS).toBe(true);
    }
    for (const code of WHYS) {
      expect(`al.why.${code}` in WORDS_RULES).toBe(true);
    }
  });
  it("registers the page under Insights, not for IT", () => {
    expect(AREAS_RULES).toHaveLength(1);
    expect(AREAS_RULES[0]).toMatchObject({ id: "insights.alerts",
      noIt: true, route: { section: "insights", rest: ["alerts"] } });
  });
  it("explains each crossing within the contract, in both languages", () => {
    const web = [...webWeek(M1, 1000), ...webWeek(M2, 800)];
    const soc = [...socWeek(M1, 9000, 90, 40000), ...socWeek(M2, 7000, 70,
      90000)];
    const rs = [rule({ compare: "fallsByPct", threshold: 20 }),
      rule({ seq: 2, data: "social", metric: "reach", threshold: 8000 }),
      rule({ seq: 3, data: "social", metric: "rate", threshold: 200 }),
      rule({ seq: 4, data: "social", metric: "spend", compare: "above",
        threshold: 50000 })];
    const out = evaluate(rs, web, soc);
    expect(out.length).toBeGreaterThanOrEqual(4);
    for (const f of out) {
      const r = rs.find((x) => x.seq === f.ruleSeq)!;
      for (const lang of ["en", "ar"] as const) {
        const e = explainAlert(r, f, { web, soc }, { lang, source: "S" });
        expect([r.seq, lang, contractProblems(e)]).toEqual([r.seq, lang,
          []]);
        expect(e.title).toBe(say(lang, "al.why"));
        if (r.metric === "spend") {
          expect(e.result.value.kind).toBe("money");
          expect(JSON.stringify(e.summary + e.steps.map((x) => x.text)))
            .not.toMatch(/90000|50000|40000|90,000|50,000/);
        }
      }
    }
  });
  it("writes a spend threshold as no text", () => {
    const r = rule({ data: "social", metric: "spend", compare: "below",
      threshold: 12345 });
    expect(watchText(r, "en")).not.toMatch(/12/);
    expect(watchText(r, "en", true)).toMatch(/is below$/);
    const k: WordKey = "al.why";
    expect(say("en", k)).toBe("Why this alert fired");
  });
});

describe("the seeded default rules", () => {
  const seeded = (role: Role): DemoState =>
    ({ ...INITIAL, role, readOnly: false, ...INS_INITIAL,
      ...RULES_INITIAL });
  it("are three rules for the HR and GM seats", () => {
    const rs = rulesOf(RULES_INITIAL.insRules);
    expect(rs).toHaveLength(3);
    expect(RULES_INITIAL.insRulesNext).toBe(4);
    expect(rs.every((r) => r.enabled && r.by === "demo-setup")).toBe(true);
    expect(rs.map((r) => r.notify)).toEqual([["hr", "gm"], ["hr", "gm"],
      ["hr", "gm"]]);
  });
  it("cross nothing on the demo day, so the inbox gains no row", () => {
    expect(AS_OF).toBe("2026-10-27");
    const rs = rulesOf(RULES_INITIAL.insRules);
    const web = loadWebsite(INS_INITIAL.insLog)?.rows ?? [];
    const soc = loadSocial(INS_INITIAL.insLog)?.rows ?? [];
    expect(web.length + soc.length).toBeGreaterThan(0);
    const ev = evaluateAll(rs, web, soc);
    expect(ev.fired.filter((f) => isCurrent(f, rs.find((r) =>
      r.seq === f.ruleSeq)!, ev))).toEqual([]);
    for (const role of ["hr", "gm"] as Role[]) {
      expect(alertNotes(d, seeded(role))).toEqual([]);
    }
  });
});
