import { describe, expect, it } from "vitest";
import { ALL_AREAS } from "../../src/nav/areas";
import { roleAllows } from "../../src/nav/registry";
import type { Role } from "../../src/demo/state";

/** The Single sign-on page (row 1): HR and IT may open it, the employee
 * seat may not, and the General manager reads it like the access pages. */
const SSO = ALL_AREAS.find((a) => a.id === "setup.sso")!;
const seat = (role: Role) => ({ role, grants: [] });

describe("single sign-on page: who may open it", () => {
  it("the employee seat cannot open the page", () => {
    expect(roleAllows(SSO, seat("employee"))).toBe(false);
    expect(roleAllows(SSO, seat("manager"))).toBe(false);
  });

  it("HR and IT seats can open the page", () => {
    expect(roleAllows(SSO, seat("hr"))).toBe(true);
    expect(roleAllows(SSO, seat("it"))).toBe(true);
  });

  it("the page is a route under the access section", () => {
    expect(SSO.route).toEqual({ section: "setup", rest: ["access", "sso"] });
  });
});
