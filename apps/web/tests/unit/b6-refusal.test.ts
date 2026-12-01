import { describe, expect, it } from "vitest";
import { mayOpen } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";
import { mayOpenPage } from "../../src/locationtrail/model";
import { mayOpenBoard } from "../../src/streaks/model";

/**
 * Refusal by URL for the B6 time pages. Each case names a route, a seat
 * and the expected answer of the route guard (`mayOpen`, the shell's one
 * guard). A refusal is asserted on the URL itself, not on a missing
 * link, so each test fails if the guard is removed or widened.
 */
const SEATS = ["hr", "gm", "it", "manager", "employee"] as const;

type Case = { name: string; route: AreaRoute; open: readonly string[] };

const CASES: readonly Case[] = [
  { name: "reader sync register", route: { section: "readers" },
    open: ["hr", "gm", "it"] },
  { name: "reader sync runs", route: { section: "readers", rest: ["runs"] },
    open: ["hr", "gm", "it"] },
  { name: "location trail setup", route: { section: "trail",
    rest: ["setup"] }, open: ["hr", "gm"] },
  { name: "location trail people", route: { section: "trail",
    rest: ["people"] }, open: ["hr", "gm"] },
  { name: "location trail own", route: { section: "trail",
    rest: ["me"] }, open: ["hr", "gm", "manager", "employee"] },
  { name: "streaks setup", route: { section: "streaks",
    rest: ["setup"] }, open: ["hr", "gm"] },
  { name: "streaks team board", route: { section: "streaks",
    rest: ["team"] }, open: ["hr", "gm", "manager"] },
  { name: "mileage setup", route: { section: "mileage",
    rest: ["setup"] }, open: ["hr", "gm"] },
];

describe("B6 refusal by URL (route guard)", () => {
  for (const c of CASES) {
    for (const seat of SEATS) {
      const want = c.open.includes(seat);
      it(`${c.name}: ${seat} ${want ? "may open" : "is refused"}`, () => {
        expect(mayOpen(seat, c.route)).toBe(want);
      });
    }
  }

  it("the IT seat is refused every B6 page that shows pay or records",
    () => {
      for (const c of CASES) {
        if (c.open.includes("it")) continue;
        expect(mayOpen("it", c.route), c.name).toBe(false);
      }
    });
});

describe("B6 refusal by URL (page guards)", () => {
  it("location trail: the employee and the manager never open the people page",
    () => {
      expect(mayOpenPage("employee", "people")).toBe(false);
      expect(mayOpenPage("manager", "people")).toBe(false);
      expect(mayOpenPage("it", "people")).toBe(false);
    });

  it("location trail: only HR and the General manager open setup", () => {
    expect(mayOpenPage("hr", "setup")).toBe(true);
    expect(mayOpenPage("gm", "setup")).toBe(true);
    expect(mayOpenPage("manager", "setup")).toBe(false);
    expect(mayOpenPage("employee", "setup")).toBe(false);
    expect(mayOpenPage("it", "setup")).toBe(false);
  });

  it("location trail: a read-only seat is refused every page", () => {
    expect(mayOpenPage("hr", "setup", true)).toBe(false);
    expect(mayOpenPage("hr", "people", true)).toBe(false);
  });

  it("streaks board: the employee and the IT seat are refused", () => {
    expect(mayOpenBoard("employee")).toBe(false);
    expect(mayOpenBoard("it")).toBe(false);
    expect(mayOpenBoard("manager")).toBe(true);
  });
});
