import { describe, expect, it } from "vitest";
import { accessOf } from "../../src/entities/access";
import { choicesFor, activeOf } from "../../src/entities/a-active";
import { MAIN_ENTITY, ALL } from "../../src/entities/types";
import { entityOf } from "../../src/entities/data";
import { reduceEntities, type EntitiesAction } from "../../src/entities/state";
import { INITIAL, type DemoState } from "../../src/demo/state";

const gm: DemoState = { ...INITIAL, role: "gm", readOnly: false,
  seatGrants: [] };
const act = (s: DemoState, a: EntitiesAction) => reduceEntities(s, a);
const withView = (s: DemoState) => act(s, { type: "ent-view", on: true,
  by: "gm" });
/** A finance officer's seat (an employee with the grant). */
const finance = (scope: string | null): DemoState => {
  const s: DemoState = { ...withView(gm), role: "employee",
    seatGrants: ["finance_officer"] as DemoState["seatGrants"] };
  return scope === null ? s : { ...s, entities: { ...s.entities,
    scopes: { finance_officer: scope } } };
};
const limited = finance("e-digital");

describe("who may limit a seat, and to which entity", () => {
  it("HR or the General manager sets the limit, with Group view on", () => {
    const s = act(withView(gm), { type: "ent-scope",
      seat: "finance_officer", entityId: "e-digital", by: "gm" });
    expect(s.entities.scopes).toEqual({ finance_officer: "e-digital" });
  });

  it("a finance seat cannot set or lift a limit: refused, unchanged",
    () => {
      const before = finance(null);
      const s = act(before, { type: "ent-scope", seat: "finance_officer",
        entityId: "e-gulf", by: "fo" });
      expect(s).toBe(before);
    });

  it("refuses a seat that is not a limitable one, and an unknown entity",
    () => {
      const g = withView(gm);
      expect(act(g, { type: "ent-scope", seat: "hr", entityId: "e-gulf",
        by: "gm" })).toBe(g);
      expect(act(g, { type: "ent-scope", seat: "accountant",
        entityId: "e-nowhere", by: "gm" })).toBe(g);
    });

  it("refuses everything while Group view is off", () => {
    const off = gm;
    expect(act(off, { type: "ent-scope", seat: "finance_officer",
      entityId: "e-digital", by: "gm" })).toBe(off);
  });

  it("lifting a limit removes it for the seat", () => {
    const office = { ...limited, role: "gm" as const, seatGrants: [] as
      never[] };
    const s = act(office, { type: "ent-scope", seat: "finance_officer",
      entityId: null, by: "gm" });
    expect(s.entities.scopes).toEqual({});
  });
});

describe("a limited seat sees one entity, by every route", () => {
  it("cannot switch to another entity, or to All entities: refused", () => {
    expect(act(limited, { type: "ent-active", id: "e-gulf" })).toBe(limited);
    expect(act(limited, { type: "ent-active", id: ALL })).toBe(limited);
    expect(act(limited, { type: "ent-active", id: MAIN_ENTITY })).toBe(
      limited);
  });

  it("may switch to its own entity", () => {
    const again = act(limited, { type: "ent-active", id: "e-digital" });
    expect(again.entities.active).toBe("e-digital");
  });

  it("is never given the consolidated view, whatever the stored choice",
    () => {
      expect(accessOf(limited).consolidated).toBe(false);
      expect(accessOf(limited).scope).toBe("e-digital");
      expect(activeOf(ALL, false, "e-digital")).toBe("e-digital");
      expect(activeOf("e-gulf", false, "e-digital")).toBe("e-digital");
    });

  it("its switcher lists its entity only, with no All entities", () => {
    const c = choicesFor(false, "e-digital");
    expect(c.map((x) => x.id)).toEqual(["e-digital"]);
    expect(choicesFor(true, "e-digital").map((x) => x.id))
      .not.toContain(ALL);
  });

  it("cannot profile, pay or recharge another entity: refused, unchanged",
    () => {
      const p = entityOf("e-gulf")!;
      expect(act(limited, { type: "ent-profile-save", entityId: "e-gulf",
        letterhead: p.letterhead, calendar: p.calendar, by: "fo",
        on: "2026-10-24" })).toBe(limited);
      expect(act(limited, { type: "ent-pay-post", entityId: "e-gulf",
        month: "2026-10", by: "fo", on: "2026-10-31" })).toBe(limited);
      expect(act(limited, { type: "ent-recharge", by: "fo", on: "2026-10-31",
        input: { from: "e-gulf", to: "e-india", date: "2026-10-23",
          ccy: "AED", amount: 10_000n, memo: "Other pair" } })).toBe(limited);
    });

  it("a recharge that involves its own entity is allowed", () => {
    const s = act(limited, { type: "ent-recharge", by: "fo",
      on: "2026-10-31", input: { from: "e-digital", to: "e-gulf",
        date: "2026-10-23", ccy: "AED", amount: 10_000n,
        memo: "Its own pair" } });
    expect(s.entities.recharges.length).toBe(
      limited.entities.recharges.length + 1);
  });
});
