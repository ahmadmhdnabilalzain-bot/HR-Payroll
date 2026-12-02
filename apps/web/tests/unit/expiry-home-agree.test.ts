import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import {
  bandHref,
  bandOfRoute,
  bandTotal,
  expiryCounts,
  expiryFor,
  inBandRows,
  urgentCount,
} from "../../src/people/expiry/model";
import { hrBoard } from "../../src/home/board/tiles";
import { waitingRows } from "../../src/home/waiting";
import { priorityLists } from "../../src/home/priorities";

const d = buildDemoData();
const at = (role: Role): DemoState => ({ ...INITIAL, role });
const tr = (k: string) => k;
const tile = (role: Role, id: string) => {
  const t = hrBoard(d, at(role)).find((x) => x.id === id);
  if (t === undefined) throw new Error(`no tile ${id}`);
  return t;
};

describe("Home's documents figures and the list agree", () => {
  const hr = at("hr");
  const counts = expiryCounts(d).byBucket;
  const rows = expiryFor(d, hr);

  it("Home's card figure is the list's rows for its band", () => {
    const card = tile("hr", "documents");
    const listed = inBandRows(d, "due-60", rows);
    expect(card.count).toBe(listed.length);
    expect(card.count).toBe(18);
    expect(card.href).toBe(bandHref("due-60"));
  });

  it("the card's facts name the bands it sums (4 + 8 + 6 = 18)", () => {
    const card = tile("hr", "documents");
    expect(card.facts[0]).toBe("Expired 4 · Next 30 days 8 · " +
      "31 to 60 days 6");
    expect(counts.expired + counts["30"] + counts["60"]).toBe(18);
  });

  it("the 30-day figure on Home is Expired plus Next 30 days", () => {
    expect(bandTotal(d, "due-30")).toBe(12);
    expect(bandTotal(d, "due-30")).toBe(urgentCount(expiryCounts(d)));
    expect(inBandRows(d, "due-30", rows).length).toBe(12);
  });

  it("each single band's list rows match its count", () => {
    for (const band of ["expired", "30", "60", "90"] as const) {
      expect(inBandRows(d, band, rows).length, band)
        .toBe(bandTotal(d, band));
    }
  });

  it("a band link opens its own band and nothing else", () => {
    expect(bandOfRoute("due-60")).toBe("due-60");
    expect(bandOfRoute("later")).toBeUndefined();
    expect(bandOfRoute(undefined)).toBeUndefined();
  });
});

describe("All N priorities lists the rows it counts", () => {
  const hr = at("hr");

  it("the priorities list has 13 rows with 4 decisions", () => {
    const lists = priorityLists(d, hr, "normal", tr, "en");
    expect(lists.items.length).toBe(hrBoard(d, hr).length);
    expect(lists.items.length).toBe(13);
    expect(lists.decisions.length).toBe(waitingRows(d, hr).total);
    expect(lists.decisions.length).toBe(4);
  });

  it("each priority row says what it is, what it concerns, urgency, link",
    () => {
      const lists = priorityLists(d, hr, "normal", tr, "en");
      for (const r of lists.items) {
        expect(r.what.length).toBeGreaterThan(0);
        expect(r.who.length).toBeGreaterThan(0);
        expect(["home.prioNeeds", "home.prioWatch", "home.prioOk"])
          .toContain(r.verb);
        expect(r.href.startsWith("#/")).toBe(true);
      }
    });
});
