import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { addOf, dueIn, elementExplanation, restructureOf }
  from "../../src/pay/elements/calc";
import { contribExplanation, contribRows, tryRow }
  from "../../src/pay/elements/contrib";
import {
  blankInput,
  settingOf,
  whyNotInput,
  type ElInput,
} from "../../src/pay/elements/model";
import { buildElPeople } from "../../src/pay/elements/people";
import type { ElAction } from "../../src/pay/elements/state";
import { say, WORDS, type WordKey } from "../../src/pay/elements/words";

/**
 * Recurring, unit and formula pay elements (24da gap 28) and the
 * contribution lines by days worked (gap 31): HR only, every action
 * audited without an amount, both switches off by default, and the
 * headline figures unchanged whatever the switches say.
 */
const d = buildDemoData();
const hr = personFor(d, "hr");
const ON = "2026-10-27T10:00:00+04:00";
const people = buildElPeople();

const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [], readOnly: false });
const as = (role: DemoState["role"], s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [], readOnly: false });
const go = (s: DemoState, a: ElAction): DemoState => reduce(s, a as Action);

const input: ElInput = { ...blankInput("2026-11"), employeeId: "emp-002",
  label: "Half-year retention", kind: "recurring", amount: 250_000,
  frequency: "half-yearly" };

describe("the switches", () => {
  it("are both off by default", () => {
    expect(settingOf(INITIAL)).toEqual({ useInNextRun: false,
      showContrib: false });
  });

  it("leave the headline figures as they are, on or off", () => {
    const before = d.headline();
    const s = go(asHr(), { type: "pel-setting", useInNextRun: true,
      showContrib: true, by: hr, on: ON });
    expect(settingOf(s)).toEqual({ useInNextRun: true, showContrib: true });
    const h = buildDemoData().headline();
    expect(h).toEqual(before);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });

  it("are saved as versions, by HR only", () => {
    const a: ElAction = { type: "pel-setting", useInNextRun: true,
      showContrib: false, by: hr, on: ON };
    expect(go(as("gm"), a).payElements.settings).toHaveLength(0);
    expect(go(as("it"), a).payElements.settings).toHaveLength(0);
    const s = go(go(asHr(), a), { ...a, useInNextRun: false });
    expect(s.payElements.settings.map((v) => v.version)).toEqual([1, 2]);
    expect(settingOf(s).useInNextRun).toBe(false);
  });
});

describe("pay elements", () => {
  it("are created, changed and ended by HR, never deleted", () => {
    let s = go(asHr(), { type: "pel-create", input, by: hr, on: ON });
    const made = s.payElements.items.at(-1)!;
    expect(made.id).toBe("PE-0005");
    s = go(s, { type: "pel-change", id: "PE-0005", input: { ...input,
      amount: 300_000 }, by: hr, on: ON });
    expect(s.payElements.items.at(-1)?.amount).toBe(300_000);
    expect(s.payElements.items.at(-1)?.changes).toHaveLength(1);
    s = go(s, { type: "pel-end", id: "PE-0005", month: "2027-04", by: hr,
      on: ON });
    const ended = s.payElements.items.at(-1)!;
    expect(ended.end).toBe("2027-04");
    expect(ended.ended?.month).toBe("2027-04");
    // An ended element no longer changes.
    const same = go(s, { type: "pel-change", id: "PE-0005",
      input, by: hr, on: ON });
    expect(same).toBe(s);
  });

  it("refuses other seats and bad input", () => {
    const a: ElAction = { type: "pel-create", input, by: hr, on: ON };
    expect(go(as("gm"), a)).toEqual(as("gm"));
    expect(go(as("employee"), a)).toEqual(as("employee"));
    expect(go(asHr(), { ...a, input: { ...input, amount: 0 } }))
      .toEqual(asHr());
    expect(whyNotInput({ ...input, label: "x" })).toBe("label");
    expect(whyNotInput({ ...input, end: "2026-01" })).toBe("end");
    expect(whyNotInput({ ...input, kind: "basic-from-gross",
      parts: [{ code: "basic", label: "B", bps: 6000 },
        { code: "h", label: "H", bps: 3000 }] })).toBe("parts");
    expect(whyNotInput({ ...input, kind: "unit", unit: "" }))
      .toBe("unit");
  });

  it("write an audit line for each action, with no amount", () => {
    const s = asHr();
    const au = (x: ElAction, st: DemoState = s) =>
      auditFor(x as Action, st, d);
    const lines = [
      au({ type: "pel-create", input, by: hr, on: ON }),
      au({ type: "pel-change", id: "PE-0001", input, by: hr, on: ON }),
      au({ type: "pel-end", id: "PE-0001", month: "2026-12", by: hr,
        on: ON }),
      au({ type: "pel-setting", useInNextRun: true, showContrib: false,
        by: hr, on: ON }),
    ];
    expect(lines.map((l) => l?.action)).toEqual(["pay.element-created",
      "pay.element-changed", "pay.element-ended", "pay.element-setting"]);
    for (const l of lines) {
      expect(l?.summary).not.toMatch(/\d[\d,]*\.\d\d|AED/);
    }
    expect(lines[0]?.subject.id).toBe("PE-0005");
    // A refused action writes nothing.
    expect(au({ type: "pel-create", input, by: hr, on: ON }, as("gm")))
      .toBeNull();
  });
});

describe("the next run", () => {
  it("is the month after the run", () => {
    expect(people.run.key).toBe("2026-10");
    expect(people.next.key).toBe("2026-11");
  });

  it("reads the samples due in November through the engine", () => {
    const due = dueIn(INITIAL.payElements.items, "2026-11");
    expect(due.map((x) => [x.rec.id, String(x.month.amount)])).toEqual([
      ["PE-0001", "150000"], ["PE-0002", "45000"], ["PE-0003", "10000"],
      ["PE-0004", "2355000"]]);
    // Quarterly from August: not in October.
    expect(dueIn(INITIAL.payElements.items, "2026-10").map((x) =>
      x.rec.id)).toEqual(["PE-0003"]);
  });

  it("adds allowance lines, and a split keeps the gross", () => {
    const due = dueIn(INITIAL.payElements.items, "2026-11");
    const one = due[0]!;
    const g = people.nextGross(one.rec.employeeId, addOf(one), null);
    expect(g).not.toBeNull();
    expect(g!.after - g!.before).toBe(150000n);
    const split = due.find((x) => x.rec.kind === "basic-from-gross")!;
    const r = restructureOf(split)!;
    expect(String(r.basic)).toBe("1413000");
    const sg = people.nextGross(split.rec.employeeId, [], r);
    expect(sg?.after).toBe(sg?.before);
  });

  it("explains each figure with the engine's amount", () => {
    const due = dueIn(INITIAL.payElements.items, "2026-11");
    for (const x of due) {
      const e = elementExplanation((k, v) => say("en", k, v), x.rec,
        x.month, "2026-11", "A person", (m) => m);
      expect(e.result.value).toEqual({ kind: "money",
        fils: x.month.amount });
      expect(e.rules.every((r) => r.status === "convention")).toBe(true);
      expect(e.steps.length).toBeGreaterThan(0);
    }
  });
});

describe("contribution lines by days worked", () => {
  const sayEn = (k: WordKey, v?: Record<string, string | number>) =>
    say("en", k, v);

  it("are Not computed for every national, with the reason", () => {
    const rows = contribRows(people.nationals(), "gpssa-dl57", 2026, 10);
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) {
      for (const l of r.lines) {
        expect([l.computed, l.amount]).toEqual([false, null]);
        expect(l.reasons.join(" ")).toMatch(/salary base/);
      }
    }
    const row = rows[0]!;
    const x = contribExplanation(sayEn, row, row.lines[0]!, "A person",
      "2026-10");
    expect(x.result.value).toEqual({ kind: "text", text: "Not computed" });
    expect(x.notComputed.join(" ")).toMatch(/Art 5\(2\)/);
    expect(x.rules.some((r) => r.status === "official" &&
      r.citation !== null)).toBe(true);
  });

  it("with Compute pension ON the confirmed values compute", () => {
    const rows = contribRows(people.nationals(), "gpssa-dl57", 2026, 10,
      true);
    const l = rows[0]!.lines.find((x) => x.computed);
    expect(l).toBeDefined();
    expect(l!.amount).not.toBeNull();
  });

  it("a part month: the days are counted, the line stays honest", () => {
    const p = people.nationals()[0]!;
    const r = tryRow(p, "gpssa-dl57", "2026-11-19", "joining")!;
    expect(r.days).toEqual({ daysWorked: 12, daysInMonth: 30,
      partial: "joining" });
    expect(r.lines[0]?.values.find((v) => v.key ===
      "contribDl57JoiningMethod")?.value).toBe("full-month");
    expect(tryRow(p, "gpssa-dl57", "2026-02-31", "joining")).toBeNull();
    expect(tryRow(p, "gcc-national", "2026-11-19", "leaving")?.lines[0]
      ?.reasons.join(" ")).toMatch(/GCC/);
  });
});

describe("the words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];
  const own = join(__dirname, "..", "..", "src", "pay", "elements");

  it("have English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === "", ar.trim() === ""]).toEqual([key,
        false, false]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("use the app's decision words and make no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(/keka|compliant|certified|accepted by/i);
    const code = readdirSync(own).filter((f) => /\.tsx?$/.test(f))
      .map((f) => readFileSync(join(own, f), "utf8")).join("\n");
    expect(code).not.toMatch(/Date\.now\(|new Date\(|Zarqan|Keka/);
    expect(readFileSync(join(own, "words.ts"), "utf8"))
      .toMatch(/NEEDS NATIVE REVIEW/);
  });
});
