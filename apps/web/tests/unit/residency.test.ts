import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { AR, EN } from "../../src/residency/words";
import type { ResidencyAction } from "../../src/residency/state";

/** SEC-019: the data residency setting, its sign off and its trail. */
const d = buildDemoSource().at({});
const as = (role: Role): DemoState => ({ ...INITIAL, role });
const act = (s: DemoState, a: ResidencyAction): DemoState => reduce(s, a);
const set = (value: "uae-hosting" | "client-server" | "not-stated",
  note = "", by = "e"): ResidencyAction => ({ type: "res-set", value, note,
  by, on: "2026-11-30T09:30:00" });

describe("residency setting", () => {
  it("starts as not stated, with no history", () => {
    const r = INITIAL.residency;
    expect(r.value).toBe("not-stated");
    expect(r.note).toBe("");
    expect(r.history).toEqual([]);
    expect(r.everSet).toBe(false);
  });

  it("HR records it the first time; IT cannot", () => {
    expect(as("it").residency).toBeDefined();
    expect(act(as("it"), set("uae-hosting")).residency.value)
      .toBe("not-stated");
    const s = act(as("hr"), set("uae-hosting", "  Our chosen host  "));
    expect(s.residency.value).toBe("uae-hosting");
    expect(s.residency.note).toBe("Our chosen host");
    expect(s.residency.history).toHaveLength(1);
    expect(s.residency.history[0]!.kind).toBe("set");
  });

  it("an unchanged setting is refused and leaves no line", () => {
    const s = as("hr");
    expect(act(s, set("not-stated"))).toBe(s);
  });

  it("after the first time HR proposes and the GM books", () => {
    const first = act(as("hr"), set("uae-hosting"));
    expect(act(first, set("client-server")).residency.value)
      .toBe("uae-hosting");
    const p = act(first, { type: "res-propose", value: "client-server",
      note: "Rack in our office", by: "e", on: "2026-11-30T09:31:00" });
    expect(p.residency.pending?.value).toBe("client-server");
    expect(p.residency.value).toBe("uae-hosting");
    const hrBook = act(p, { type: "res-book", by: "e",
      on: "2026-11-30T09:32:00" });
    expect(hrBook.residency.pending).not.toBeNull();
    const booked = act({ ...p, role: "gm" }, { type: "res-book", by: "g",
      on: "2026-11-30T09:32:00" });
    expect(booked.residency.value).toBe("client-server");
    expect(booked.residency.note).toBe("Rack in our office");
    expect(booked.residency.pending).toBeNull();
    expect(booked.residency.history.map((e) => e.kind))
      .toEqual(["set", "proposed", "booked"]);
  });

  it("the GM can decline; HR can withdraw; history only grows", () => {
    const first = act(as("hr"), set("uae-hosting"));
    const p = act(first, { type: "res-propose", value: "not-stated",
      note: "", by: "e", on: "2026-11-30T09:31:00" });
    const w = act(p, { type: "res-withdraw", by: "e",
      on: "2026-11-30T09:32:00" });
    expect(w.residency.pending).toBeNull();
    const p2 = act(w, { type: "res-propose", value: "client-server",
      note: "", by: "e", on: "2026-11-30T09:33:00" });
    const dec = act({ ...p2, role: "gm" }, { type: "res-decline", by: "g",
      on: "2026-11-30T09:34:00",
      reason: "Client needs the current setting" });
    expect(dec.residency.value).toBe("uae-hosting");
    expect(dec.residency.history.map((e) => e.kind)).toEqual(["set",
      "proposed", "withdrawn", "proposed", "declined"]);
  });

  it("the GM changes it at once and the note is length-limited", () => {
    const first = act(as("hr"), set("uae-hosting"));
    const s = act({ ...first, role: "gm" },
      set("client-server", "x".repeat(900), "g"));
    expect(s.residency.value).toBe("client-server");
    expect(s.residency.note.length).toBeLessThanOrEqual(300);
    expect(s.residency.history.at(-1)!.kind).toBe("booked");
  });

  it("every change writes one audit line, without the note", () => {
    const s = as("hr");
    const a = set("uae-hosting", "secret place note");
    const line = auditFor(a, s, d);
    expect(line?.action).toBe("setup.residency-set");
    expect(line?.summary).not.toContain("secret place note");
  });

  it("Arabic words match English keys and placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const ph = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(ph(AR[k]), k).toEqual(ph(EN[k]));
      expect(AR[k].length, k).toBeGreaterThan(0);
    }
    for (const t of [...Object.values(EN), ...Object.values(AR)]) {
      expect(t.toLowerCase()).not.toContain("approved");
    }
  });
});
