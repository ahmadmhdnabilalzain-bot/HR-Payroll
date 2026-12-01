import { describe, expect, it } from "vitest";
import type { FeedbackEntry } from "../../src/perf/feedback/state";
import { valuesAudit } from "../../src/perf/values/audit";
import {
  nameBlank,
  reduceValues,
  VALUES_INITIAL,
  type ValuesAction,
  type ValuesSlice,
} from "../../src/perf/values/state";
import { valueReport } from "../../src/perf/values/selectors";
import { W } from "../../src/perf/values/words";
import { AREAS } from "../../src/perf/values/areas";

const NAME = { en: "Care", ar: "الرعاية" };
const DESC = { en: "We look after people.", ar: "نعتني بالناس." };
const save = (over: Partial<Extract<ValuesAction, { type: "val-save" }>>,
  role: "hr" | "gm" | "manager" | "employee" | "it" = "hr"): ValuesAction =>
  ({ type: "val-save", id: null, name: NAME, description: DESC,
    behaviours: [], by: "emp-001", role, at: "2026-12-01", ...over });
const at = (s: ValuesSlice, id: string) => s.perfValues.find((v) =>
  v.id === id);

describe("core values reducer", () => {
  it("starts with four demo values and the counter at five", () => {
    expect(VALUES_INITIAL.perfValues.map((v) => v.id))
      .toEqual(["val-1", "val-2", "val-3", "val-4"]);
    expect(VALUES_INITIAL.nextValue).toBe(5);
    for (const v of VALUES_INITIAL.perfValues) {
      expect(v.name.en).toMatch(/^Demo value/);
      expect(v.description.en)
        .toBe("Demo value, replace with the company's own");
    }
  });

  it("adds a value with the next id", () => {
    const s = reduceValues(VALUES_INITIAL, save({}));
    expect(s.nextValue).toBe(6);
    expect(s.perfValues.at(-1)).toEqual({ id: "val-5", name: NAME,
      description: DESC, behaviours: [] });
  });

  it("edits a value in place and keeps its id", () => {
    const s = reduceValues(VALUES_INITIAL, save({ id: "val-2",
      name: { en: "Trust", ar: "الثقة" } }));
    expect(s.perfValues.map((v) => v.id))
      .toEqual(["val-1", "val-2", "val-3", "val-4"]);
    expect(at(s, "val-2")?.name.en).toBe("Trust");
    expect(s.nextValue).toBe(5);
  });

  it("refuses a blank name in either language", () => {
    expect(reduceValues(VALUES_INITIAL, save({ name: { en: " ", ar: "x" } })))
      .toBe(VALUES_INITIAL);
    expect(reduceValues(VALUES_INITIAL, save({ name: { en: "x", ar: "" } })))
      .toBe(VALUES_INITIAL);
    expect(nameBlank({ en: "", ar: "" })).toBe(true);
  });

  it("refuses everyone but HR and the General manager", () => {
    for (const role of ["manager", "employee", "it"] as const) {
      expect(reduceValues(VALUES_INITIAL, save({}, role)))
        .toBe(VALUES_INITIAL);
      expect(reduceValues(VALUES_INITIAL, { type: "val-remove",
        id: "val-1", by: "emp-002", role, at: "2026-12-01" }))
        .toBe(VALUES_INITIAL);
    }
    expect(reduceValues(VALUES_INITIAL, save({}, "gm")).nextValue).toBe(6);
  });

  it("drops empty behaviour rows and trims the text", () => {
    const s = reduceValues(VALUES_INITIAL, save({ behaviours: [
      { en: " Check in ", ar: " تابع " }, { en: " ", ar: "" }] }));
    expect(s.perfValues.at(-1)?.behaviours)
      .toEqual([{ en: "Check in", ar: "تابع" }]);
  });

  it("removes a value and leaves the feedback that names it alone", () => {
    const feedback: FeedbackEntry[] = [{ id: 1, fromId: "emp-002",
      toId: "emp-003", kind: "praise", text: "Thanks", valueIds: ["val-2"],
      goalId: null, visibility: "manager", on: "2026-11-02",
      requestId: null }];
    const state: ValuesSlice & { perfFeedback: typeof feedback } =
      { ...VALUES_INITIAL, perfFeedback: feedback };
    const s = reduceValues(state, { type: "val-remove", id: "val-2",
      by: "emp-001", role: "hr", at: "2026-12-01" });
    expect(s.perfValues.map((v) => v.id)).toEqual(["val-1", "val-3", "val-4"]);
    expect(s.perfFeedback).toBe(feedback);
    expect(s.perfFeedback[0]?.valueIds).toEqual(["val-2"]);
    const rows = valueReport({ perfValues: s.perfValues,
      perfFeedback: s.perfFeedback }, "2026-01-01", "2026-12-31", () => null);
    expect(rows.find((r) => r.valueId === "val-2")?.count).toBe(1);
  });

  it("a remove of an unknown id changes nothing", () => {
    expect(reduceValues(VALUES_INITIAL, { type: "val-remove", id: "val-9",
      by: "emp-001", role: "hr", at: "2026-12-01" })).toBe(VALUES_INITIAL);
  });
});

describe("core values audit line", () => {
  const line = (a: ValuesAction, s: ValuesSlice) => {
    const c = { s, d: {} as never, who: "Sara",
      make: (action: string, area: string, subject: unknown,
        summary: string) => ({ action, area, subject, summary }) };
    return valuesAudit(a, c as never) as unknown as
      { action: string; summary: string } | null;
  };

  it("names who added, changed and removed a value", () => {
    const added = line(save({}), VALUES_INITIAL);
    expect(added?.action).toBe("setup.value-added");
    expect(added?.summary).toBe("Sara added the core value Care.");
    const changed = line(save({ id: "val-1" }), VALUES_INITIAL);
    expect(changed?.action).toBe("setup.value-changed");
    const removed = line({ type: "val-remove", id: "val-1", by: "emp-001",
      role: "hr", at: "2026-12-01" }, VALUES_INITIAL);
    expect(removed?.action).toBe("setup.value-removed");
    expect(removed?.summary).toContain("Demo value one");
  });
});

describe("core values words and areas", () => {
  it("has Arabic for every word and never says approved", () => {
    for (const p of Object.values(W)) {
      expect(p.ar).toMatch(/[؀-ۿ]/);
      expect(p.en).not.toMatch(/approved/i);
    }
  });

  it("puts the Setup entry under Setup with values. ids", () => {
    const setup = AREAS.find((a) => a.id === "values.setup");
    expect(setup?.section).toBe("setup");
    expect(setup?.route).toEqual({ section: "perf-values",
      rest: ["manage"] });
    expect(setup?.roles).toEqual(["hr", "gm"]);
    for (const a of AREAS) expect(a.id.startsWith("values.")).toBe(true);
  });
});

