import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { As, source } from "../helpers/show";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen, roleAllows } from "../../src/nav/registry";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { SsoSetup } from "../../src/sso/SsoSetup";
import { ToastProvider } from "../../src/ui/Toast";

/** The Setup switch's value, read by the gate. The real switch state is
 * the feature-switch worker's; here the test sets the value directly. */
const sw = vi.hoisted(() => ({ on: true }));
vi.mock("../../src/feature-switch/mirror", async (orig) => {
  const m = await orig<typeof import("../../src/feature-switch/mirror")>();
  return { ...m, featureOn: (id: string) => id === "sso" ? sw.on
    : m.featureOn(id as never) };
});

/** The Single sign-on page (C4): HR and the General manager only. Every
 * other seat is refused BY URL (the shell's guard) and by the page itself
 * (its view renders the "outside" answer). Each refusal test fails if its
 * guard is removed: the page then shows its settings and its log. */
const SSO = ALL_AREAS.find((a) => a.id === "setup.sso")!;
const ROUTE = { section: "setup", rest: ["access", "sso"] };
const seat = (role: Role) => ({ role, grants: [] });
const ALL_SEATS: readonly Role[] = ["hr", "gm", "manager", "employee", "it"];
const OPEN_SEATS: readonly Role[] = ["hr", "gm"];
const REFUSED_SEATS = ALL_SEATS.filter((r) => !OPEN_SEATS.includes(r));

beforeEach(() => {
  history.replaceState(null, "", "#/setup/access/sso");
  sw.on = true;
});
afterEach(() => {
  cleanup();
  history.replaceState(null, "", location.pathname);
});

function page(role: Role) {
  return render(createElement(LocaleProvider, null,
    createElement(DemoProvider, { source },
      createElement(ToastProvider, null,
        createElement(As, { role }, createElement(SsoSetup))))));
}

describe("single sign-on page: refused by URL (shell guard)", () => {
  it("the area is HR and General manager only, and not for IT", () => {
    expect(SSO.roles).toEqual(["hr", "gm"]);
    expect(SSO.noIt).toBe(true);
    expect(SSO.route).toEqual(ROUTE);
  });

  it.each(REFUSED_SEATS)("the %s seat is refused the route", (r) => {
    expect(roleAllows(SSO, seat(r))).toBe(false);
    expect(mayOpen(r, ROUTE)).toBe(false);
  });

  it.each(OPEN_SEATS)("the %s seat may open the route", (r) => {
    expect(roleAllows(SSO, seat(r))).toBe(true);
    expect(mayOpen(r, ROUTE)).toBe(true);
  });

  it("the IT seat is refused even if it types the address", () => {
    expect(mayOpen("it", { section: "setup", rest: ["access", "sso"] }))
      .toBe(false);
  });
});

describe("single sign-on page: refused by the page itself", () => {
  it.each(OPEN_SEATS)("the %s seat sees the settings and the log", (r) => {
    page(r);
    expect(screen.queryByRole("heading", { name: "Sign-in log" })).not.toBeNull();
    expect(screen.queryByRole("heading", { name: "Test sign-in" })).not.toBeNull();
  });

  it.each(REFUSED_SEATS)("the %s seat sees no settings and no log", (r) => {
    page(r);
    expect(screen.queryByRole("heading", { name: "Sign-in log" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Test sign-in" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Identity provider" })).toBeNull();
  });

  it("with the Setup switch off, even HR is refused the page", () => {
    sw.on = false;
    page("hr");
    expect(screen.queryByRole("heading", { name: "Sign-in log" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Test sign-in" })).toBeNull();
  });
});
