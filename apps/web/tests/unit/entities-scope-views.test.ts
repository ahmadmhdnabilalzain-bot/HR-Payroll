import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { accessOf } from "../../src/entities/access";
import { entityGate } from "../../src/entities/b-fx";
import { directoryFor, mayReachGroupPerson, type Seat }
  from "../../src/entities/directory";
import { ALL, MAIN_ENTITY } from "../../src/entities/types";
import { convTag, crossConvs, entityTag } from "../../src/messages/cross";
import { isSeedId, seedShownFor } from "../../src/books/recurring/seedView";
import { RECURRING_SEED } from "../../src/books/recurring/seed";

const DATE = "2026-10-24";
const d = buildDemoData();
/** A seat in the group view, limited to one entity (or not). */
const seat = (scope: string | null, role = "employee"): Seat => ({
  role, readOnly: false, seatGrants: scope === null ? [] : [
    "finance_officer"],
  entities: { groupView: true, moves: [],
    scopes: scope === null ? {} : { finance_officer: scope } } });
const state = (over: Partial<DemoState["entities"]>, role = "gm") =>
  ({ ...INITIAL, role, readOnly: false, seatGrants: [],
    entities: { ...INITIAL.entities, groupView: true, ...over } }) as
    DemoState;
const limitedState = (scope: string) => ({ ...state({}, "employee"),
  seatGrants: ["finance_officer"],
  entities: { ...INITIAL.entities, groupView: true,
    scopes: { finance_officer: scope } } }) as DemoState;

describe("messages: a limited seat sees its own entity's people only", () => {
  it("lists the group people of its entity, and all 14 unlimited", () => {
    const own = directoryFor(seat("e-digital"), DATE);
    expect(own.length).toBeGreaterThan(0);
    expect(own.every((e) => e.entityId === "e-digital")).toBe(true);
    expect(directoryFor(seat(null), DATE)).toHaveLength(14);
  });

  it("refuses to reach another entity's person, not the bank's", () => {
    expect(mayReachGroupPerson(seat("e-digital"), "grp-007", DATE))
      .toBe(false);
    expect(mayReachGroupPerson(seat("e-digital"), "grp-001", DATE))
      .toBe(true);
    expect(mayReachGroupPerson(seat("e-digital"), "emp-001", DATE))
      .toBe(true);
  });

  it("the cross-entity chat is refused when its person is elsewhere", () => {
    expect(crossConvs(d, limitedState("e-gulf"))).toEqual([]);
    expect(crossConvs(d, limitedState("e-digital"))).toHaveLength(1);
  });

  it("names no other entity in a tag, and shows its own", () => {
    const gulf = limitedState("e-gulf");
    expect(entityTag(d, gulf, "grp-001")).toBeNull();
    const digital = limitedState("e-digital");
    expect(entityTag(d, digital, "grp-001")).toBe(
      "Zarqan Digital Services FZ-LLC");
    // grp-001 (Digital) is hidden from this seat; grp-007 (Gulf) is its own.
    expect(convTag(d, gulf, { id: "c", kind: "group", title: "t",
      memberIds: ["grp-001", "grp-007"], posterIds: [], pinned: false },
    "emp-001")).toBe("Zarqan Gulf Services LLC");
  });
});

describe("the entity ledger: a limited seat cannot open another entity", () => {
  it("refuses another entity's ledger, and opens its own", () => {
    expect(entityGate("e-gulf", "e-bank", "e-digital")).toBeNull();
    expect(entityGate("e-digital", "e-bank", "e-digital")).toBe("e-digital");
    expect(entityGate(undefined, "e-bank", "e-digital")).toBe("e-digital");
  });

  it("an unlimited seat keeps the bank as before", () => {
    expect(entityGate(undefined, MAIN_ENTITY, null)).toBe(MAIN_ENTITY);
    expect(entityGate("e-gulf", MAIN_ENTITY, null)).toBe("e-gulf");
  });

  it("a limited seat is never given the consolidated view", () => {
    expect(accessOf(limitedState("e-digital")).consolidated).toBe(false);
  });
});

describe("the seed with Group view on: the main entity and All only", () => {
  it("shows under the bank and All entities, not under another entity", () => {
    expect(seedShownFor(state({ active: MAIN_ENTITY }))).toBe(true);
    expect(seedShownFor(state({ active: ALL }))).toBe(true);
    expect(seedShownFor(state({ active: "e-digital" }))).toBe(false);
    expect(seedShownFor(state({ active: "e-gulf" }))).toBe(false);
  });

  it("is shown as always with Group view off", () => {
    expect(seedShownFor(state({ groupView: false, active: "e-digital" })))
      .toBe(true);
  });

  it("a seat limited to another entity does not see it", () => {
    expect(seedShownFor(limitedState("e-digital"))).toBe(false);
  });

  it("knows the seeded ids and no others", () => {
    for (const e of RECURRING_SEED) {
      const id = (e as unknown as { template: { id: string } }).template.id;
      expect(isSeedId(id)).toBe(true);
    }
    expect(isSeedId("rt-1")).toBe(false);
  });
});
