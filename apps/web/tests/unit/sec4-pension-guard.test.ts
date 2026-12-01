import { describe, expect, it } from "vitest";
import { mayOpen } from "../../src/nav/registry";
import { GRANT_IDS, grantOf } from "../../src/nav/seats";
import type { AreaRoute } from "../../src/nav/types";

/**
 * Refusal by URL for the pension and DEWS reports (HR and the General
 * manager only). The route guard (`mayOpen`, App.tsx) must refuse an IT
 * seat, and no grant may open the pages for it.
 */
const PAGES: readonly { name: string; route: AreaRoute }[] = [
  { name: "pension contributions",
    route: { section: "reports", rest: ["pension-contributions"] } },
  { name: "DEWS statement",
    route: { section: "reports", rest: ["dews-statement"] } },
];

describe("pension and DEWS reports: the route guard", () => {
  for (const p of PAGES) {
    it(`${p.name}: the IT seat is refused`, () => {
      expect(mayOpen("it", p.route)).toBe(false);
    });
    it(`${p.name}: HR and the General manager may open`, () => {
      expect(mayOpen("hr", p.route)).toBe(true);
      expect(mayOpen("gm", p.route)).toBe(true);
    });
    it(`${p.name}: no grant opens it for an IT seat`, () => {
      const areas = GRANT_IDS.flatMap((g) => grantOf(g).areas);
      const id = p.route.rest?.[0] === "pension-contributions"
        ? "reports.pension-contributions" : "reports.dews-statement";
      expect(areas).not.toContain(id);
    });
  }
});
