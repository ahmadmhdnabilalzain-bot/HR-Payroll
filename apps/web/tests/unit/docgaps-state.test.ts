import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { AREAS } from "../../src/docgaps/areas";
import { docGapsNotes, docGapsTasks } from "../../src/docgaps/feeds";
import { readGaps } from "../../src/docgaps/gaps";
import { teamGaps, viewOf, mayAct } from "../../src/docgaps/model";
import module from "../../src/docgaps/module";
import type { DocGapsAction } from "../../src/docgaps/state";
import { AR, EN, sayFor } from "../../src/docgaps/words";
import { buildRegistry, registry } from "../../src/kernel/registry";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const HR = personFor(d, "hr");
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const send = (s: DemoState, a: DocGapsAction): DemoState =>
  reduce(s, a as unknown as Action);
const base = { on: TODAY, by: HR };
const started = (): DemoState => send(as("hr"),
  { type: "dg-starter", ...base });

describe("default and starter", () => {
  it("starts with no rules and flags nothing", () => {
    const r = readGaps(d, as("hr"));
    expect(INITIAL.dgRules).toEqual([]);
    expect(r.ev.gaps).toEqual([]);
    expect(r.summary).toEqual([]);
  });
  it("the starter adds rules once, and they flag people", () => {
    const s = started();
    expect(s.dgRules.length).toBeGreaterThan(0);
    expect(send(s, { type: "dg-starter", ...base })).toBe(s);
    expect(readGaps(d, s).ev.asked).toBeGreaterThan(0);
  });
});

describe("rules are versioned", () => {
  it("an edit keeps the earlier version; switching off is reversible",
    () => {
      let s = send(as("hr"), { type: "dg-rule-add", kind: "photo",
        scope: { by: "grade", grade: 3 }, from: "2026-01-01", ...base });
      const id = s.dgRules[0]!.id;
      expect(send(s, { type: "dg-rule-add", kind: "photo",
        scope: { by: "grade", grade: 3 }, from: "2026-02-01", ...base }))
        .toBe(s);
      s = send(s, { type: "dg-rule-edit", id, kind: "photo",
        scope: { by: "grade", grade: 4 }, from: "2026-01-01", ...base });
      const r = s.dgRules[0]!;
      expect([r.version, r.history.length, r.history[0]?.scope])
        .toEqual([2, 1, { by: "grade", grade: 3 }]);
      s = send(s, { type: "dg-rule-active", id, active: false, ...base });
      expect(s.dgRules[0]?.active).toBe(false);
      const same = { type: "dg-rule-active" as const, id, active: false,
        ...base };
      expect(send(s, same)).toBe(s);
      s = send(s, { type: "dg-rule-active", id, active: true, ...base });
      expect(s.dgRules[0]?.version).toBe(4);
    });
  it("refuses a rule with no valid grade or role", () => {
    const s = as("hr");
    expect(send(s, { type: "dg-rule-add", kind: "photo",
      scope: { by: "role", role: " " }, from: TODAY, ...base })).toBe(s);
  });
});

describe("reminders, waivers", () => {
  it("one reminder per person and kind in 7 days (idempotent)", () => {
    const s = started();
    const g = readGaps(d, s).ev.gaps[0]!;
    const a: DocGapsAction = { type: "dg-remind", items: [g, g],
      ...base };
    const s1 = send(s, a);
    expect(s1.dgReminders).toHaveLength(1);
    expect(send(s1, a)).toBe(s1);
    const later = send(s1, { ...a, on: "2099-01-01" });
    expect(later.dgReminders).toHaveLength(2);
  });
  it("a waiver needs a reason, is taken back, and moves the gap", () => {
    const s = started();
    const g = readGaps(d, s).ev.gaps[0]!;
    const w: DocGapsAction = { type: "dg-waive", employeeId: g.employeeId,
      kind: g.kind, reason: "  ", ...base };
    expect(send(s, w)).toBe(s);
    const s1 = send(s, { ...w, reason: "Held by the bank" });
    const before = readGaps(d, s).ev.gaps.length;
    expect(readGaps(d, s1).ev.gaps).toHaveLength(before - 1);
    expect(send(s1, { ...w, reason: "again" })).toBe(s1);
    const id = s1.dgWaivers[0]!.id;
    const s2 = send(s1, { type: "dg-unwaive", id, ...base });
    expect(readGaps(d, s2).ev.gaps).toHaveLength(before);
    expect(send(s2, { type: "dg-unwaive", id, ...base })).toBe(s2);
  });
});

describe("audit: one line per action, no reason", () => {
  it("writes a line for every action type", () => {
    let s = as("hr");
    const lines: string[] = [];
    const run = (a: DocGapsAction): void => {
      const l = auditFor(a as unknown as Action, s, d);
      expect(l).not.toBeNull();
      lines.push(`${l?.summary} ${l?.subject.label}`);
      s = send(s, a);
    };
    run({ type: "dg-starter", ...base });
    run({ type: "dg-rule-add", kind: "labour-card", scope: { by: "all" },
      from: TODAY, ...base });
    const id = s.dgRules.at(-1)!.id;
    run({ type: "dg-rule-edit", id, kind: "labour-card",
      scope: { by: "grade", grade: 2 }, from: TODAY, ...base });
    run({ type: "dg-rule-active", id, active: false, ...base });
    const g = readGaps(d, s).ev.gaps[0]!;
    run({ type: "dg-remind", items: [g], ...base });
    run({ type: "dg-waive", employeeId: g.employeeId, kind: g.kind,
      reason: "secret reason", ...base });
    run({ type: "dg-unwaive", id: s.dgWaivers[0]!.id, ...base });
    expect(lines).toHaveLength(7);
    expect(lines.join("\n")).not.toContain("secret");
  });
  it("a refused reminder writes nothing", () => {
    const s = started();
    const g = readGaps(d, s).ev.gaps[0]!;
    const s1 = send(s, { type: "dg-remind", items: [g], ...base });
    expect(auditFor({ type: "dg-remind", items: [g], ...base } as
      unknown as Action, s1, d)).toBeNull();
  });
});

describe("seats and the person's inbox", () => {
  it("IT sees nothing; a person sees their own; HR alone acts", () => {
    expect([viewOf(as("it")), viewOf(as("employee")),
      viewOf(as("manager")), viewOf(as("gm")), viewOf(as("hr"))])
      .toEqual(["none", "own", "team", "all", "all"]);
    expect([mayAct(as("hr")), mayAct(as("gm")),
      mayAct(as("hr", { readOnly: true }))]).toEqual([true, false, false]);
  });
  it("a manager's team is a subset of everyone", () => {
    const s = started();
    const all = readGaps(d, s).ev.gaps;
    const t = teamGaps(d, as("manager"), all);
    expect(t.length).toBeLessThanOrEqual(all.length);
  });
  it("a reminder becomes a note and a task for that person only", () => {
    const s = started();
    const g = readGaps(d, s).ev.gaps[0]!;
    const s1 = send(s, { type: "dg-remind", items: [g], ...base });
    const me = (r: Role) => ({ ...s1, role: r });
    const holder = (["employee", "manager", "hr", "gm", "it"] as Role[])
      .find((r) => personFor(d, r) === g.employeeId);
    if (holder !== undefined) {
      expect(docGapsNotes(d, me(holder))).toHaveLength(1);
      expect(docGapsTasks(d, me(holder))).toHaveLength(1);
    }
    expect(docGapsNotes(d, as("hr"))).toEqual([]);
    expect(docGapsTasks(d, as("employee"))).toEqual([]);
  });
});

describe("module and words", () => {
  it("is in the real registry; areas are for the right seats", () => {
    const r = registry();
    expect(r.sections()).toContain("docgaps");
    expect(r.slices().reducers.has("dg-remind")).toBe(true);
    expect(AREAS.every((a) => !(a.roles ?? []).includes("it"))).toBe(true);
    expect(r.ownerOf("area", "people.docgaps")).toBe("docgaps");
  });
  it("a module that is off adds no areas, notes or tasks", () => {
    const r = buildRegistry([module]);
    const off = (id: string): boolean => id !== "docgaps";
    expect(r.notes(off)).toEqual([]);
    expect(r.tasks(off)).toEqual([]);
    expect(r.notes()).toHaveLength(1);
  });
  it("Arabic has every key with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const ph = (v: unknown): string[] => [...new Set(
      JSON.stringify(v).match(/\{\w+\}/g) ?? [])].sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(ph(AR[k]), k).toEqual(ph(EN[k]));
    }
    expect(JSON.stringify(AR)).not.toMatch(/approved/i);
    expect(sayFor("ar")("remind")).not.toBe(sayFor("en")("remind"));
  });
});
