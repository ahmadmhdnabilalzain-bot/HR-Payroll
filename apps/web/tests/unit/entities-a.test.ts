import { describe, expect, it } from "vitest";
import { activeOf, choicesFor, switcherShown }
  from "../../src/entities/a-active";
import { groupRows, rowOf } from "../../src/entities/a-consol";
import { draftOf, readDraft } from "../../src/entities/a-profile";
import { groupViewAction } from "../../src/entities/a-palette";
import { ENTITIES, entityOf } from "../../src/entities/data";
import { ENTITIES_INITIAL } from "../../src/entities/state";
import { AR_A, EN_A } from "../../src/entities/words-a";
import { parse } from "../../src/shell/actions/text";
import { INITIAL } from "../../src/demo/state";

const main = { headcount: 31, grossFils: 93_868_094n };
const ctx = (role: string, on: boolean, readOnly = false) => ({
  state: { ...INITIAL, role, readOnly, seatGrants: [],
    entities: { ...ENTITIES_INITIAL.entities, groupView: on } },
  dispatch: () => undefined } as never);

describe("switcher choices", () => {
  it("lists every entity, and All only for a consolidated seat", () => {
    expect(choicesFor(false).map((c) => c.id))
      .toEqual(ENTITIES.map((e) => e.id));
    const all = choicesFor(true);
    expect(all.at(-1)?.id).toBe("all");
    expect(all.at(-1)?.ccy).toBeNull();
    expect(all[0]?.ccy).toBe("AED");
  });
  it("falls back to the bank when a seat may not see All", () => {
    expect(activeOf("all", false)).toBe("e-bank");
    expect(activeOf("all", true)).toBe("all");
    expect(activeOf("e-gulf", false)).toBe("e-gulf");
    expect(activeOf("e-nowhere", true)).toBe("e-bank");
  });
  it("is shown only with Group view on and a seat that may look", () => {
    expect(switcherShown(false, true)).toBe(false);
    expect(switcherShown(true, false)).toBe(false);
    expect(switcherShown(true, true)).toBe(true);
  });
});

describe("consolidated rows", () => {
  it("adds the rows up and keeps the bank's figures as given", () => {
    const g = groupRows(ENTITIES_INITIAL.entities, main);
    if (!g.ok) throw new Error("rates are missing");
    expect(rowOf(g.c, "e-bank")?.costAed).toBe(main.grossFils);
    expect(g.c.headcount).toBe(g.c.rows.reduce((n, r) => n + r.headcount,
      0));
    expect(g.c.costAed).toBe(g.c.rows.reduce((n, r) => n + r.costAed, 0n));
    expect(rowOf(g.c, "e-gulf")?.working?.fromRow).not.toBeNull();
  });
  it("says which rate is missing when one is voided", () => {
    const e = { ...ENTITIES_INITIAL.entities,
      voids: Array.from({ length: 21 }, (_, i) => ({ id:
        `RT-${String(i + 1).padStart(4, "0")}`, by: "x", on: "x",
      reason: "test" })) };
    const g = groupRows(e, main);
    expect(g.ok).toBe(false);
  });
});

describe("profile draft", () => {
  const e = entityOf("e-gulf")!;
  it("reads a good draft back as the record", () => {
    const r = readDraft(draftOf(e));
    expect(r.ok && r.calendar).toEqual(e.calendar);
    expect(r.ok && r.letterhead.line1).toEqual(e.letterhead.line1);
  });
  it("refuses days outside 1 to 28 and a missing first line", () => {
    const d = draftOf(e);
    expect(readDraft({ ...d, cut: "0" })).toEqual({ ok: false,
      why: "a.pf.badDay" });
    expect(readDraft({ ...d, pay: "29" }).ok).toBe(false);
    expect(readDraft({ ...d, pay: "2.5" }).ok).toBe(false);
    expect(readDraft({ ...d, l1ar: " " })).toEqual({ ok: false,
      why: "a.pf.noLine" });
  });
});

describe("palette action", () => {
  const q = parse("switch on group view");
  it("is for HR and the General manager only", () => {
    expect(groupViewAction.can(ctx("hr", false))).toBe(true);
    expect(groupViewAction.can(ctx("gm", false))).toBe(true);
    expect(groupViewAction.can(ctx("it", false))).toBe(false);
    expect(groupViewAction.can(ctx("employee", false))).toBe(false);
    expect(groupViewAction.can(ctx("gm", false, true))).toBe(false);
  });
  it("offers on when off and off when on", () => {
    expect(groupViewAction.offers(ctx("hr", false), q)[0]?.title)
      .toBe("Switch on Group view");
    expect(groupViewAction.offers(ctx("hr", true), q)[0]?.title)
      .toBe("Switch off Group view");
    expect(groupViewAction.offers(ctx("hr", false), parse("run pay")))
      .toEqual([]);
  });
});

describe("words", () => {
  it("has every key in both languages with the same placeholders", () => {
    expect(Object.keys(AR_A).sort()).toEqual(Object.keys(EN_A).sort());
    const ph = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN_A)) {
      expect(ph(AR_A[k]!), k).toEqual(ph(EN_A[k]!));
      expect(k.startsWith("a.")).toBe(true);
      expect(EN_A[k]).not.toMatch(/approved/i);
    }
  });
});

describe("why-not keys have Arabic", () => {
  it("every e.err key is in both languages with the same holes", async () => {
    const { EN_E, AR_E } = await import("../../src/entities/words-e");
    expect(Object.keys(AR_E).sort()).toEqual(Object.keys(EN_E).sort());
    for (const k of Object.keys(EN_E)) {
      const holes = (t: string): string[] => t.match(/\{\w+\}/g) ?? [];
      expect(holes(AR_E[k] ?? "")).toEqual(holes(EN_E[k] ?? ""));
    }
  });
});
