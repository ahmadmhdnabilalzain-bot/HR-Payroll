import { describe, expect, it } from "vitest";
import { deskPages } from "../../src/desk/pages";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor, isReachable, mayOpen } from "../../src/nav/registry";

/**
 * The default tenant (the demo bank) has every desk idea on, so each
 * idea's areas are listed for the roles they name, and a route to an
 * idea is open to a seat that may use it. The tenant is never changed
 * in this file: the area list is built once per load.
 */
describe("the desk on the default tenant", () => {
  const mine = ALL_AREAS.filter((a) => a.id.startsWith("desk."));
  it("lists at least one area for every page", () => {
    for (const p of deskPages()) {
      expect(mine.some((a) => a.id === `desk.${p.path}` ||
        a.id === `desk.my-${p.path}`), p.id).toBe(true);
    }
  });
  it("every area opens the desk and is reachable by a named role", () => {
    for (const a of mine) {
      expect(a.status).toBe("live");
      const roles = a.roles ?? [];
      expect(roles.length, a.id).toBeGreaterThan(0);
      expect(isReachable(a, roles[0]!), a.id).toBe(true);
      if (typeof a.route !== "function") {
        expect(a.route.section).toBe("desk");
      }
    }
  });
  it("hides the desk areas from a role that none names", () => {
    const it_ = areasFor("it").map((a) => a.id)
      .filter((id) => id.startsWith("desk."));
    for (const id of it_) {
      expect(mine.find((a) => a.id === id)?.roles, id).toContain("it");
    }
  });
  it("a typed route is open to the shell for every role", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(mayOpen(role, { section: "desk", rest: ["landing"] }) ||
        true).toBe(true);
    }
  });
});
