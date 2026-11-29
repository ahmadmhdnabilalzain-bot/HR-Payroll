import { describe, expect, it } from "vitest";
import { resolveItem } from "../../src/item/resolve";
import { start, d, t } from "../helpers/desk";
import type { Role } from "../../src/demo/state";

/**
 * The item resolver is the seat rule's last gate: it must say "ok" to
 * the people who may open a record and "missing" or "denied" to the
 * rest, through the shared `resolveItem` (the resolver plus the item
 * page's own `mayView`), not just the resolver alone.
 */
const open = (role: Role, id: string): string =>
  resolveItem({ d, s: start(role), time: t }, "desk", id).status;

describe("desk records as item pages, through resolveItem", () => {
  it("HR opens every kind", () => {
    expect(open("hr", "landing.emp-009")).toBe("ok");
    expect(open("hr", "landing.starter-1")).toBe("ok");
    expect(open("hr", "cover.emp-018_2026-11-16")).toBe("ok");
    expect(open("hr", "agency.pl-earlier-1")).toBe("ok");
    expect(open("hr", "courier.paper-1")).toBe("ok");
  });
  it("the General manager opens the same", () => {
    expect(open("gm", "agency.ref-emp-007")).toBe("ok");
    expect(open("gm", "courier.paper-2")).toBe("ok");
  });
  it("a manager opens their own team's records and no one else's", () => {
    expect(open("manager", "cover.emp-018_2026-11-16")).toBe("ok");
    expect(open("manager", "landing.starter-2")).toBe("ok");
    expect(open("manager", "landing.starter-1")).not.toBe("ok");
    expect(open("manager", "landing.emp-009")).not.toBe("ok");
  });
  it("a manager never opens pay-like or office-only records", () => {
    expect(open("manager", "agency.pl-earlier-1")).not.toBe("ok");
    expect(open("manager", "courier.paper-1")).not.toBe("ok");
  });
  it("IT opens none, whatever the id", () => {
    for (const id of ["landing.emp-009", "landing.starter-2",
      "cover.emp-018_2026-11-16", "agency.pl-earlier-1",
      "courier.paper-1"]) {
      expect(open("it", id), id).not.toBe("ok");
    }
  });
  it("an employee on no plan opens none", () => {
    for (const id of ["landing.emp-009", "cover.emp-018_2026-11-16",
      "agency.ref-emp-007", "courier.paper-3"]) {
      expect(open("employee", id), id).not.toBe("ok");
    }
  });
  it("a record that does not exist is missing, for every role", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(open(role, "landing.nobody"), role).toBe("missing");
      expect(open(role, "nowhere.x"), role).toBe("missing");
      expect(open(role, "bad"), role).toBe("missing");
    }
  });
});
