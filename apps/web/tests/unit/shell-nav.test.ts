import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type Role } from "../../src/demo/state";
import { BIZ_IDS, bizAreas, bizFor, bizOfRoute } from "../../src/nav/biz";
import { indexedIds, indexGroups, indexPills, indexSections }
  from "../../src/nav/indexModel";
import { createT } from "../../src/i18n/t";
import { addRecent, dropView, EMPTY_NAV, parseNav, PINS_MAX, RECENT_MAX,
  saveView, togglePin } from "../../src/nav/navPrefs";
import { areasFor } from "../../src/nav/registry";
import { isBizEntry, phoneSlots, railFor, railRoute, RAIL_MAX }
  from "../../src/nav/rail";
import { scopeOf, groupsFor } from "../../src/shell/scope";
import { close, cycle, follow, HOME_ID, initTabs, open, parseTabs,
  retitle, select, TABS_MAX } from "../../src/shell/tabs/tabStore";

const d = buildDemoData();
const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const ctx = (role: Role) => ({ data: d, state: { ...INITIAL, role } });

describe("the rail", () => {
  it("has at most seven words for every role, Home first", () => {
    for (const role of ROLES) {
      const rail = railFor(role);
      expect(rail.filter((e) => !isBizEntry(e)).length, role)
        .toBeLessThanOrEqual(RAIL_MAX);
      expect(rail[0]?.id).toBe("home");
    }
  });
  it("gives the deciding seats an Inbox after Home", () => {
    expect(railFor("hr").map((e) => e.id).slice(0, 2))
      .toEqual(["home", "inbox"]);
    expect(railFor("employee").some((e) => e.id === "inbox")).toBe(false);
  });
  it("shows no pay to IT", () => {
    expect(railFor("it").some((e) => e.id === "pay")).toBe(false);
  });
  it("names four phone slots, Pay in for HR", () => {
    const slots = phoneSlots(railFor("hr")).map((e) => e.id);
    expect(slots).toEqual(["home", "inbox", "people", "pay"]);
    expect(phoneSlots(railFor("it")).length).toBe(4);
    expect(phoneSlots(railFor("employee")).length).toBe(4);
  });
});

describe("Finance, Sales, Purchase and Stock", () => {
  const ids = (role: Role) => railFor(role).filter(isBizEntry)
    .map((e) => e.id);
  it("HR and GM have all four on the rail, after Reports", () => {
    for (const role of ["hr", "gm"] as const) {
      expect(ids(role), role).toEqual(["finance", "sales", "purchase",
        "stock"]);
      const rail = railFor(role).map((e) => e.id);
      expect(rail.indexOf("finance"), role)
        .toBe(rail.indexOf("reports") + 1);
    }
  });
  it("the manager reaches the till and Purchase; IT and employee none",
    () => {
    expect(ids("manager")).toEqual(["sales", "purchase"]);
    expect(ids("it")).toEqual([]);
    expect(ids("employee")).toEqual([]);
  });
  it("each entry opens a page its seat can open, in its own business",
    () => {
      for (const role of ROLES) {
        for (const e of railFor(role).filter(isBizEntry)) {
          const r = railRoute(e, role, ctx(role));
          const mine = bizAreas(role, e.id as never);
          expect(mine.length, `${role} ${e.id}`).toBeGreaterThan(0);
          expect(bizOfRoute(role, r, ctx(role)), `${role} ${e.id}`)
            .toBe(e.id);
        }
      }
    });
  it("lists the pages the Deal Kit looked for, under the right word", () => {
    const rows = (id: "finance" | "sales" | "purchase" | "stock") =>
      indexGroups("hr", id, ctx("hr"), "en", "More", "", createT("en"))
        .flatMap((g) => g.rows.map((r) => r.href));
    expect(rows("finance")).toEqual(expect.arrayContaining(["#/ledger/trial",
      "#/taxreturns/vat", "#/pay-run/recon", "#/budgets/plan"]));
    expect(rows("sales")).toEqual(expect.arrayContaining(["#/crm/pipeline",
      "#/sales/invoices", "#/crm/quotes"]));
    expect(rows("purchase")).toEqual(expect.arrayContaining([
      "#/purchase/orders", "#/payables/bills", "#/payables/suppliers"]));
    expect(rows("stock")).toEqual(expect.arrayContaining([
      "#/stock/items", "#/stock/valuation", "#/stock/low"]));
  });
  it("shows the same pages in Arabic with Arabic group names", () => {
    for (const id of BIZ_IDS) {
      const ar = indexGroups("hr", id, ctx("hr"), "ar", "More", "",
        createT("ar"));
      expect(ar.length, id).toBeGreaterThan(0);
      for (const g of ar) expect(g.label, id).toMatch(/[\u0600-\u06FF]/);
    }
  });
  it("the sheet's pills add the businesses a seat has pages in", () => {
    expect(indexPills("hr").slice(-4)).toEqual([...BIZ_IDS]);
    expect(indexPills("it")).toEqual(indexSections("it"));
    expect(bizFor("employee")).toEqual([]);
  });
  it("links, never moves: every page is still in its own section", () => {
    for (const role of ROLES) {
      const got = indexedIds(role, ctx(role), "en");
      for (const id of BIZ_IDS) {
        for (const a of bizAreas(role, id)) expect(got.has(a.id)).toBe(true);
      }
    }
  });
});

describe("every area stays reachable (the index sheet)", () => {
  it.each(ROLES)("%s reaches every reachable area from the index", (role) => {
    const want = areasFor(role).map((a) => a.id);
    const got = indexedIds(role, ctx(role), "en");
    const missing = want.filter((id) => !got.has(id));
    expect(missing).toEqual([]);
  });
  it("the sections the index offers cover the rail words", () => {
    for (const role of ROLES) {
      const sections = indexSections(role);
      for (const e of railFor(role)) {
        if (e.id === "home" || e.id === "inbox") continue;
        expect(sections, `${role} ${e.id}`).toContain(e.section);
        expect(indexPills(role), `${role} ${e.id}`).toContain(e.index);
      }
    }
  });
});

describe("per-person nav prefs", () => {
  it("pins toggle and are capped", () => {
    let p = togglePin(EMPTY_NAV, "people.everyone");
    expect(p.pins).toEqual(["people.everyone"]);
    p = togglePin(p, "people.everyone");
    expect(p.pins).toEqual([]);
    for (let i = 0; i < PINS_MAX + 3; i++) p = togglePin(p, `a${i}`);
    expect(p.pins.length).toBe(PINS_MAX);
  });
  it("recent keeps the newest first, without repeats", () => {
    let p = EMPTY_NAV;
    for (let i = 0; i < RECENT_MAX + 2; i++) {
      p = addRecent(p, { href: `#/x/${i}`, label: `x${i}`, at: i });
    }
    p = addRecent(p, { href: "#/x/5", label: "x5", at: 99 });
    expect(p.recent.length).toBe(RECENT_MAX);
    expect(p.recent[0]?.href).toBe("#/x/5");
    expect(p.recent.filter((r) => r.href === "#/x/5").length).toBe(1);
  });
  it("saved views replace by id and drop", () => {
    let p = saveView(EMPTY_NAV, { id: "a", label: "A", href: "#/a" });
    p = saveView(p, { id: "a", label: "A2", href: "#/a" });
    expect(p.saved).toEqual([{ id: "a", label: "A2", href: "#/a" }]);
    expect(dropView(p, "a").saved).toEqual([]);
  });
  it("reads junk as the defaults", () => {
    expect(parseNav("{not json")).toEqual(EMPTY_NAV);
    expect(parseNav(null)).toEqual(EMPTY_NAV);
    expect(parseNav(JSON.stringify({ folded: true, pins: [1, "ok"] }))
      .pins).toEqual(["ok"]);
    expect(parseNav(JSON.stringify({ folded: true })).folded).toBe(true);
  });
});

describe("tabs", () => {
  const start = initTabs("#/home", "Home");
  it("opens next to the active tab and goes to it", () => {
    const a = open(start, "#/people/emp-001", "Aisha");
    expect(a.tabs.map((t) => t.title)).toEqual(["Home", "Aisha"]);
    expect(a.active).toBe(a.tabs[1]?.id);
  });
  it("switches to a page that is already open instead of repeating it",
    () => {
      const a = open(open(start, "#/x", "X"), "#/y", "Y");
      const b = open(a, "#/x", "X");
      expect(b.tabs.length).toBe(3);
      expect(b.active).toBe(a.tabs[1]?.id);
    });
  it("never closes the home tab; the neighbour takes over", () => {
    const a = open(open(start, "#/x", "X"), "#/y", "Y");
    expect(close(a, HOME_ID)).toBe(a);
    const b = close(a, a.active);
    expect(b.tabs.length).toBe(2);
    expect(b.active).toBe(b.tabs[1]?.id);
  });
  it("the active tab follows the route and takes its heading", () => {
    const a = open(start, "#/x", "x");
    const b = follow(a, "#/z", "z");
    expect(b.tabs[1]?.href).toBe("#/z");
    expect(retitle(b, "#/z", "Zed").tabs[1]?.title).toBe("Zed");
    expect(retitle(b, "#/other", "Nope")).toBe(b);
  });
  it("cycles and wraps", () => {
    const a = open(start, "#/x", "X");
    expect(cycle(a, 1)?.id).toBe(HOME_ID);
    expect(cycle(select(a, HOME_ID), -1)?.id).toBe(a.tabs[1]?.id);
  });
  it("makes room at the limit and keeps the home tab", () => {
    let a = start;
    for (let i = 0; i < TABS_MAX + 3; i++) a = open(a, `#/p/${i}`, `p${i}`);
    expect(a.tabs.length).toBe(TABS_MAX);
    expect(a.tabs[0]?.id).toBe(HOME_ID);
  });
  it("restores a stored state and refuses junk", () => {
    const a = open(start, "#/x", "X");
    expect(parseTabs(JSON.stringify(a))).toEqual(a);
    expect(parseTabs("nope")).toBeNull();
    expect(parseTabs(JSON.stringify({ tabs: [], active: "t0", n: 1 })))
      .toBeNull();
  });
});

describe("command scopes", () => {
  it("reads the prefixes", () => {
    expect(scopeOf("> pay")).toEqual({ scope: "actions", text: "pay" });
    expect(scopeOf("@aisha")).toEqual({ scope: "people", text: "aisha" });
    expect(scopeOf("/people")).toEqual({ scope: "pages", text: "people" });
    expect(scopeOf("?overtime")).toEqual({ scope: "ask", text: "overtime" });
    expect(scopeOf("overtime")).toEqual({ scope: "all", text: "overtime" });
  });
  it("shows the answer first, and Recent first when nothing is typed",
    () => {
      expect(groupsFor("all", "overtime")[0]).toBe("answer");
      expect(groupsFor("all", "")[0]).toBe("recent");
      expect(groupsFor("actions", "x")).toEqual(["actions"]);
    });
});
