import { describe, expect, it } from "vitest";
import { ALLOW, EVERY_SEAT } from "../../e2e/blank-allow";
import { leakRoutes } from "../../e2e/leak-routes";

/**
 * The allow-list of deliberately clear routes (LEDGER 24v) stays
 * honest: every entry has a real reason, names seats that exist, and
 * points at a route that seat can open. The walk itself (a browser,
 * e2e/blank-pages.spec.ts) fails for a blank route that is not listed
 * and for a listed one that is no longer blank.
 */
const routes = leakRoutes();

describe("the blank-page allow-list", () => {
  it("gives every entry a reason of a sentence or more", () => {
    for (const a of ALLOW) {
      expect(a.why.trim().length, a.key).toBeGreaterThan(24);
    }
  });

  it("lists each route and seat once", () => {
    const seen = new Set<string>();
    for (const a of ALLOW) {
      for (const s of a.seats) {
        const k = `${s} ${a.key}`;
        expect(seen.has(k), `twice: ${k}`).toBe(false);
        seen.add(k);
      }
    }
  });

  it("names only seats that exist and routes they can open", () => {
    for (const a of ALLOW) {
      expect(a.seats.length, a.key).toBeGreaterThan(0);
      const route = a.key.replace(/ \[.*\]$/, "");
      for (const s of a.seats) {
        expect(EVERY_SEAT as readonly string[], a.key).toContain(s);
        // Profile tabs are walked by their own test, not by the list.
        if (/^#\/people\/emp-\d{3}(\/[a-z]+)?$/.test(route)) continue;
        expect(routes[s] ?? [], `${s} cannot open ${route}`)
          .toContain(route);
      }
    }
  });

  it("keeps the list short enough to read", () => {
    expect(ALLOW.length).toBeLessThanOrEqual(60);
  });
});
