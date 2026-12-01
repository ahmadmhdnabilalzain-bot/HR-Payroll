import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useDemo, DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { DevplanView } from "../../src/talentx/devplan/DevplanView";
import { resetTalent } from "../../src/talentx/switch/mirror";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * The access rules of the development plan pages, drawn: the wrong
 * seat gets the "not for you" page, and a switch that is off shows the
 * "not on" page, never a blank screen or someone else's plan.
 */
afterEach(() => {
  cleanup();
  resetTalent();
});

/** Switches the extra on (HR does it) before its children mount. */
function SwitchOn(p: { on: boolean; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(!p.on);
  useEffect(() => {
    if (!p.on) return;
    dispatch({ type: "talent-switch", feature: "devplan", on: true,
      by: "emp-028", role: "hr", at: source.at({}).people.asOf } as never);
    setReady(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ready ? <>{p.children}</> : null;
}

function open(role: Role, rest: string[], on = true) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}>
            <SwitchOn on={on}>
              <DevplanView rest={rest} />
            </SwitchOn>
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const OUTSIDE = /This page is/;

describe("who may open the development plan pages", () => {
  it("HR sees the list of plans once the extra is on", async () => {
    open("hr", ["list"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "Development plans" })).toBeTruthy();
    expect(screen.getByText("Rafiq Hossain")).toBeTruthy();
  });
  it("IT gets the not-for-you page on the list and on a plan", async () => {
    open("it", ["list"]);
    expect(await screen.findByText(OUTSIDE)).toBeTruthy();
    cleanup();
    open("it", ["person", "emp-017"]);
    expect(await screen.findByText(OUTSIDE)).toBeTruthy();
  });
  it("an employee gets the not-for-you page on someone else's plan",
    async () => {
      open("employee", ["person", "emp-012"]);
      expect(await screen.findByText(OUTSIDE)).toBeTruthy();
    });
  it("an employee sees their own plan", async () => {
    open("employee", ["person", "emp-017"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: /Jose Reyes/ })).toBeTruthy();
  });
  it("a line manager gets the not-for-you page on a plan outside their team",
    async () => {
      open("manager", ["person", "emp-012"]);
      expect(await screen.findByText(OUTSIDE)).toBeTruthy();
    });
  it("a line manager sees a report's plan", async () => {
    open("manager", ["person", "emp-019"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: /Shamma Al Zaabi/ })).toBeTruthy();
  });
  it("with the switch off, every page shows the not-on page", async () => {
    open("hr", ["list"], false);
    expect(await screen.findByText(/is not on for your company/))
      .toBeTruthy();
  });
});
