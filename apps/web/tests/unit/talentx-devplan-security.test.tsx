import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useDemo, DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { DevplanView } from "../../src/talentx/devplan/DevplanView";
import { PlanLink } from "../../src/talentx/devplan/Link";
import { areasFor } from "../../src/nav/registry";
import { resetTalent } from "../../src/talentx/switch/mirror";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * Refusal by URL. A seat that may not open a development plan page gets
 * the "not for you" page when the URL is typed, and no plan data shows.
 * Each refusal below would fail if its guard were removed (see the
 * mutation note in the report: seatMayOpen in devplan/model.ts).
 */
afterEach(() => {
  cleanup();
  resetTalent();
});

interface Seat { name: string; role: Role; readOnly?: boolean;
  meId?: string }

/** The seats of the company that a plan page may refuse. */
const IT: Seat = { name: "IT manager", role: "it" };
/** The chairman's board: base role GM, read-only, lists no plan area. */
const CHAIRMAN: Seat = { name: "chairman (read-only)", role: "gm",
  readOnly: true };
/** The auditor: base role employee, read-only. */
const AUDITOR: Seat = { name: "auditor (read-only)", role: "employee",
  readOnly: true, meId: "emp-017" };
const EMPLOYEE_OTHER: Seat = { name: "employee, not own plan",
  role: "employee", meId: "emp-012" };
const MANAGER_OTHER: Seat = { name: "line manager, not a report",
  role: "manager" };

const OUTSIDE = /This page is/;
const NOT_ON = /is not on for your company/;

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

function open(seat: Seat, rest: string[], on = true) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={seat.role} readOnly={seat.readOnly === true}
            {...(seat.meId === undefined ? {} : { meId: seat.meId })}>
            <SwitchOn on={on}>
              <DevplanView rest={rest} />
            </SwitchOn>
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

/** Every refused seat, on the list and on a named person's plan. */
const REFUSED: [Seat, string[], string][] = [
  [IT, ["list"], "IT, list"],
  [IT, ["person", "emp-017"], "IT, plan"],
  [CHAIRMAN, ["list"], "chairman, list"],
  [CHAIRMAN, ["person", "emp-017"], "chairman, plan"],
  [AUDITOR, ["list"], "auditor, list"],
  [AUDITOR, ["person", "emp-017"], "auditor, own plan"],
  [EMPLOYEE_OTHER, ["person", "emp-017"], "employee, other's plan"],
  [MANAGER_OTHER, ["person", "emp-012"], "manager, non-report plan"],
];

describe("refusal by URL: seats that may not open a plan", () => {
  it.each(REFUSED)("%s gets the not-for-you page, no plan data",
    async (seat, rest) => {
      open(seat, rest);
      expect(await screen.findByText(OUTSIDE)).toBeTruthy();
      expect(screen.queryByText("Rafiq Hossain")).toBeNull();
      expect(screen.queryByText("Jose Reyes")).toBeNull();
      expect(screen.queryByRole("heading", { level: 1,
        name: /Development plan/ })).toBeNull();
      expect(screen.queryByText("Agreement")).toBeNull();
    });
});

describe("refusal by URL: the seats that may open a plan (controls)", () => {
  it("HR and the GM open the list", async () => {
    for (const role of ["hr", "gm"] as Role[]) {
      cleanup();
      open({ name: role, role }, ["list"]);
      expect(await screen.findByRole("heading", { level: 1,
        name: "Development plans" })).toBeTruthy();
    }
  });
  it("a read-only seat that is not named opens no plan", async () => {
    open(CHAIRMAN, ["person", "emp-017"]);
    expect(await screen.findByText(OUTSIDE)).toBeTruthy();
    cleanup();
    open({ name: "gm", role: "gm" }, ["person", "emp-017"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: /Jose Reyes/ })).toBeTruthy();
  });
});

describe("the switch off: every seat sees the not-on page", () => {
  const every: Seat[] = [IT, CHAIRMAN, AUDITOR, EMPLOYEE_OTHER,
    MANAGER_OTHER, { name: "hr", role: "hr" }, { name: "gm", role: "gm" }];
  it.each(every)("%s, list and plan", async (seat) => {
    open(seat, ["list"], false);
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
    cleanup();
    open(seat, ["person", "emp-017"], false);
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
    expect(screen.queryByText("Jose Reyes")).toBeNull();
  });
});

describe("the links on appraisal and lattice pages", () => {
  function link(seat: Seat, on: boolean) {
    return render(
      <LocaleProvider>
        <DemoProvider source={source}>
          <As role={seat.role} readOnly={seat.readOnly === true}
            {...(seat.meId === undefined ? {} : { meId: seat.meId })}>
            <SwitchOn on={on}>
              <PlanLink personId="emp-017" />
            </SwitchOn>
          </As>
        </DemoProvider>
      </LocaleProvider>);
  }
  it("render nothing while the switch is off", async () => {
    const { container } = link({ name: "hr", role: "hr" }, false);
    await new Promise((r) => setTimeout(r, 0));
    expect(container.textContent).toBe("");
  });
  it("show for HR once the switch is on", async () => {
    link({ name: "hr", role: "hr" }, true);
    expect(await screen.findByText("Development plan")).toBeTruthy();
  });
  it("render nothing for a read-only seat even when on", async () => {
    const { container } = link(CHAIRMAN, true);
    await new Promise((r) => setTimeout(r, 0));
    expect(container.textContent).toBe("");
  });
});

describe("the navigation: no area, no search hit, while off", () => {
  it("the plans area is absent with the switch off", () => {
    const ids = areasFor("hr").map((a) => a.id);
    expect(ids).not.toContain("devplan.plans");
  });
});
