import { cleanup, render, screen } from "@testing-library/react";
import { createElement, useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { As, source } from "../helpers/show";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen, roleAllows } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { SsoSetup } from "../../src/sso/SsoSetup";
import { SignIn } from "../../src/shell/SignIn";
import { useDemo } from "../../src/demo/state";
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
const ROUTE: AreaRoute = { section: "setup", rest: ["access", "sso"] };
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

const heading = (name: string) => screen.queryByRole("heading", { name });

/** The app's providers around a tree (children passed as props). */
function providers(children: ReactNode) {
  return createElement(LocaleProvider, { children:
    createElement(DemoProvider, { source, children:
      createElement(ToastProvider, { children }) }) });
}

function page(role: Role) {
  return render(providers(createElement(As, { role,
    children: createElement(SsoSetup) })));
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
    expect(heading("Sign-in log")).not.toBeNull();
    expect(heading("Test sign-in")).not.toBeNull();
  });

  it.each(REFUSED_SEATS)("the %s seat sees no settings and no log", (r) => {
    page(r);
    expect(heading("Sign-in log")).toBeNull();
    expect(heading("Test sign-in")).toBeNull();
    expect(heading("Identity provider")).toBeNull();
  });

  it("with the Setup switch off, even HR is refused the page", () => {
    sw.on = false;
    page("hr");
    expect(heading("Sign-in log")).toBeNull();
    expect(heading("Test sign-in")).toBeNull();
  });
});

/** Turns the company's own setting on once the page mounts. */
function SettingOn() {
  const { dispatch } = useDemo();
  useEffect(() => {
    dispatch({ type: "sso-setting", change: { on: true } });
  }, [dispatch]);
  return null;
}

const SIGN_IN_OPTION = "Sign in with your company account " +
  "(Demo identity provider)";

describe("sign-in screen: the sign-in option honours the switch", () => {
  function signIn() {
    return render(providers(createElement("div", { children: [
      createElement(SettingOn, { key: "on" }),
      createElement(SignIn, { key: "in",
        onSignedIn: () => undefined }),
    ] })));
  }

  it("shows the option when the switch is on and the company setting is on",
    () => {
      sw.on = true;
      signIn();
      expect(screen.queryByRole("button", { name: SIGN_IN_OPTION }))
        .not.toBeNull();
    });

  it("hides the option when the switch is off, even with the setting on",
    () => {
      sw.on = false;
      signIn();
      expect(screen.queryByRole("button", { name: SIGN_IN_OPTION }))
        .toBeNull();
    });
});
