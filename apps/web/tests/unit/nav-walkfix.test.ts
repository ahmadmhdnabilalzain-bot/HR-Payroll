/**
 * WALK FIX 15: the rail, the phone bar, the Me landing page and the
 * phone's More sheet, per seat. Pure: no browser.
 */
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { hrefOf } from "../../src/demo/route";
import { INITIAL } from "../../src/demo/state";
import { personalAreas, personalFor } from "../../src/nav/personal";
import { mayOpen, WORD } from "../../src/nav/registry";
import { railCount, railCountKey, railFor, railRoute, railTarget,
  type RailEntry } from "../../src/nav/rail";
import type { Seat, Viewer } from "../../src/nav/seats";

const d = buildDemoData();

/** The six seats the walk uses (the finance seat is an employee with
 * the finance officer grant). */
const SEATS: Record<string, Viewer> = {
  employee: "employee",
  manager: "manager",
  hr: "hr",
  gm: "gm",
  it: "it",
  finance: { role: "employee", grants: ["finance_officer"] } as Seat,
};

const ctx = (who: Viewer) => {
  const seat = typeof who === "string" ? { role: who, grants: [] }
    : who;
  return { data: d, state: { ...INITIAL, role: seat.role,
    seatGrants: [...seat.grants] } };
};

const hrefOfEntry = (e: RailEntry, who: Viewer): string => {
  const r = railRoute(e, who);
  return hrefOf(r.section, ...(r.rest ?? []));
};

describe.each(Object.entries(SEATS))("the rail for %s", (_name, who) => {
  const entries = railFor(who);

  it("gives no two entries the same address", () => {
    const hrefs = entries.map((e) => hrefOfEntry(e, who));
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("names each entry with its target page's title key", () => {
    for (const e of entries) {
      const t = railTarget(e, who);
      expect(e.label, e.id).toBe(t.title);
    }
  });

  it("opens only pages this seat may open (the route guard agrees)", () => {
    for (const e of entries) {
      const r = railRoute(e, who);
      expect(mayOpen(who, r), e.id).toBe(true);
    }
  });

  it("names a badge by what it counts, never a bare number", () => {
    for (const e of entries) {
      const key = railCountKey(e, who);
      if (railTarget(e, who).count === null) continue;
      expect(key, e.id).toMatch(/^shell\.count(Decisions|Leave|Section)$/);
      expect(railCount(e, who, ctx(who)) === null ||
        typeof railCount(e, who, ctx(who)) === "number").toBe(true);
    }
  });
});

describe("the labels and targets the walk asked for", () => {
  it("an employee's leave item is Time off, on #/time-off", () => {
    const e = railFor("employee").find((x) => x.id === "time");
    expect(e?.label).toBe("timeoff.title");
    expect(hrefOfEntry(e!, "employee")).toBe("#/time-off");
    expect(railCount(e!, "employee", ctx("employee"))).toBeNull();
  });

  it("a manager's Operations is the Operations hub, not Time off", () => {
    const e = railFor("manager").find((x) => x.id === "time");
    expect(e?.label).toBe(WORD.time);
    expect(hrefOfEntry(e!, "manager")).toBe(hrefOf("s", "time"));
  });

  it("a manager's Requests no longer opens Time off", () => {
    const e = railFor("manager").find((x) => x.id === "requests");
    expect(e?.label).toBe(WORD.requests);
    expect(hrefOfEntry(e!, "manager")).not.toBe("#/time-off");
  });

  it("Me opens the personal landing page on every rail that shows it", () => {
    // The finance seat's bar has eight words: the rule that moves the
    // last one into "All pages" leaves its Me off the rail (as before).
    for (const who of ["employee", "manager"] as const) {
      const e = railFor(who).find((x) => x.id === "me");
      expect(e?.label).toBe("shell.navMe");
      expect(hrefOfEntry(e!, who)).toBe("#/me");
      expect(personalFor(who).length).toBeGreaterThan(0);
    }
  });

  it("the personal groups read My pay, My time, My requests, My record "
    + "and My team, in that order", () => {
    const groups = personalFor("employee").map((g) => g.label);
    expect(groups).toEqual(["nav.personalPay", "nav.personalTime",
      "nav.personalRequests", "nav.personalRecord", "nav.personalTeam"]);
  });

  it("the phone More sheet lists the personal pages first", () => {
    for (const who of ["employee", "manager"] as const) {
      const first = personalAreas(who).map((a) => a.id);
      expect(first[0]).toBe("me.payslips");
      expect(first).toContain("me.leave");
      expect(first).toContain("me.org");
    }
  });

  it("HR reaches Checks before pay from the pay run page", async () => {
    const { canOpenPayArea } = await import("../../src/pay/derive");
    expect(canOpenPayArea("hr", "gate")).toBe(true);
    expect(canOpenPayArea("gm", "gate")).toBe(true);
    expect(canOpenPayArea("employee", "gate")).toBe(false);
  });
});
