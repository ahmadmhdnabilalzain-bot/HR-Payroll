import { DAYRULES_DEFAULT_POLICY as D } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { shortDaysOf } from "../../src/hrflags/flags";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { AREAS } from "../../src/dayrules/areas";
import { monthOf, monthsOf, summaryOf } from "../../src/dayrules/month";
import { dayExplanation, payExplanation } from "../../src/dayrules/explain";
import {
  DAYRULES_INITIAL,
  dayrulesPolicyIfOn,
  dayrulesPolicyOf,
  dayrulesVersionOf,
} from "../../src/dayrules/state";
import { DR_AR, DR_EN, drText } from "../../src/dayrules/text";
import { contractProblems } from "../../src/components/explain/types";
import { dayrulesEvaluate } from "@payroll/engine";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const as = (role: Role): DemoState => ({ ...INITIAL, role });
const save = (s: DemoState, over = {}): DemoState => reduce(s, {
  type: "dyr-policy", by: "x", on: TODAY, policy: { ...D, ...over } });

beforeAll(async () => { await loadTimeSource(); }, 60000);

describe("the policy slice", () => {
  it("starts empty and reads the neutral starting values", () => {
    expect(INITIAL.dayrulesPolicy).toEqual(DAYRULES_INITIAL.dayrulesPolicy);
    expect(dayrulesVersionOf(INITIAL)).toBeNull();
    expect(dayrulesPolicyOf(INITIAL)).toEqual(D);
    expect(dayrulesPolicyIfOn(INITIAL)).toBeNull();
  });
  it("each save is a new version, newest last, nothing edited", () => {
    const s1 = save(as("hr"), { standardMinutes: 420 });
    const s2 = save(s1, { standardMinutes: 450 });
    expect(s2.dayrulesPolicy.map((v) => v.version)).toEqual([1, 2]);
    expect(s2.dayrulesPolicy[0]?.standardMinutes).toBe(420);
    expect(dayrulesPolicyOf(s2).standardMinutes).toBe(450);
    expect(dayrulesPolicyIfOn(s2)?.standardMinutes).toBe(450);
    expect(s2.dayrulesPolicy[1]).toMatchObject({ by: "x", on: TODAY });
  });
  it("normalises wild input", () => {
    const s = save(as("hr"), { overtimeBps: 1, standardMinutes: 1e9 });
    expect(dayrulesPolicyOf(s)).toMatchObject({ overtimeBps: 10000,
      standardMinutes: 1440 });
  });
});

describe("the audit line", () => {
  it("names the version and no figure", () => {
    const s = as("hr");
    const a = auditFor({ type: "dyr-policy", by: "x", on: TODAY,
      policy: { ...D, overtimeBps: 33333 } }, s, d);
    const text = JSON.stringify(a);
    expect(text).toContain("version 1");
    expect(text).not.toContain("33333");
    expect(a?.area).toBe("setup");
  });
});

describe("Arabic parity", () => {
  const keys = Object.keys(DR_EN);
  const holes = (x: string): string[] => [...x.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("same keys, same placeholders, nothing empty", () => {
    expect(Object.keys(DR_AR).sort()).toEqual([...keys].sort());
    for (const k of keys) {
      const en = (DR_EN as Record<string, string>)[k] ?? "";
      const ar = (DR_AR as Record<string, string>)[k] ?? "";
      expect(ar.trim(), k).not.toBe("");
      expect(holes(ar), k).toEqual(holes(en));
    }
  });
  it("never says 'approved' and makes no authority claim", () => {
    const all = [...Object.values(DR_EN)].join(" ").toLowerCase();
    expect(all).not.toContain("approved");
    expect(all).not.toContain("certified");
    expect(all).not.toContain("compliant");
  });
  it("fills placeholders", () => {
    expect(drText("en", "set.saved", { n: 3 })).toBe("Saved as version 3.");
    expect(drText("ar", "set.saved", { n: 3 })).toContain("3");
  });
});

describe("areas and seats", () => {
  it("both are HR and the General manager; IT is shut out", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["setup.day-rules",
      "time.days-from-hours"]);
    for (const a of AREAS) {
      expect(a.roles).toEqual(["hr", "gm"]);
      expect(a.noIt).toBe(true);
      expect(a.status).toBe("live");
    }
  });
});

describe("Days from hours reads the time data and changes nothing", () => {
  const p = dayrulesPolicyOf(INITIAL);
  it("classes a month; a day's figures add up", () => {
    const ym = monthsOf(TODAY)[0] ?? TODAY.slice(0, 7);
    const people = d.people.people().filter((x) => x.status !== "left");
    let seen = 0;
    for (const x of people) {
      for (const day of monthOf(d, INITIAL, p, x.id, ym)) {
        if (day.result === null) continue;
        seen += 1;
        const r = day.result;
        expect(r.regularMinutes + r.overtimeMinutes +
          r.outsideWindowMinutes).toBe(r.workedMinutes);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it("is read only: the hrflags shortfalls are the same before and after",
    () => {
      const before = [...shortDaysOf(d, INITIAL)];
      const s = save(INITIAL, { standardMinutes: 300 });
      monthOf(d, s, dayrulesPolicyOf(s), "emp-001", TODAY.slice(0, 7));
      expect([...shortDaysOf(d, INITIAL)]).toEqual(before);
      // The existing screens do not read the new policy.
      expect(shortDaysOf(d, s)).toEqual(shortDaysOf(d, INITIAL));
    });
  it("unjustified absent days become days of pay and an amount", () => {
    const ym = monthsOf(TODAY)[0] ?? TODAY.slice(0, 7);
    for (const x of d.people.people()) {
      const days = monthOf(d, INITIAL, p, x.id, ym);
      const sum = summaryOf(days, { ...p, absentPayCentiDays: 150 });
      expect(sum.centiDays).toBe(sum.unjustified * 150);
    }
  });
});

describe("the explain drawer contract", () => {
  it("a classed day and a pay effect pass the contract check", () => {
    const r = dayrulesEvaluate({ dayType: "working", inMinute: 480,
      outMinute: 1140 }, D);
    for (const lang of ["en", "ar"] as const) {
      const e = dayExplanation(lang, { id: "x", name: "N", date: TODAY,
        clock: "08:00 - 19:00", result: r, version: 1 });
      expect(contractProblems(e)).toEqual([]);
      const pe = payExplanation(lang, { id: "y", name: "N", days: 2,
        centiDays: 200, rate: 100000n as never, pay: 200000n as never,
        p: D, version: 1 });
      expect(contractProblems(pe)).toEqual([]);
    }
  });
});
