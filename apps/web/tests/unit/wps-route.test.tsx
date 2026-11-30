import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { AREAS } from "../../src/nav/areas/wps-route";
import { routeExplain } from "../../src/setup/wps-route/explain";
import {
  reduceWpsRoute,
  WPS_ROUTE_INITIAL,
  type WpsRouteSlice,
} from "../../src/setup/wps-route/state";
import { WpsRoute } from "../../src/setup/wps-route/WpsRoute";
import { wps as tenantRoute } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

afterEach(cleanup);

const host = (role: string, readOnly = false) =>
  ({ ...WPS_ROUTE_INITIAL, role, readOnly });
const act = { type: "wps-route-set" as const, from: "required" as const,
  to: "excluded" as const, by: "emp-001", on: "2026-11-26T09:30:00Z" };

describe("the route's reducer", () => {
  it("HR and the General manager change it, with a log line", () => {
    for (const role of ["hr", "gm"]) {
      const s = reduceWpsRoute(host(role), act);
      expect(s.wpsRoute.chosen).toBe("excluded");
      expect(s.wpsRoute.log).toEqual([{ seq: 1, from: "required",
        to: "excluded", by: "emp-001", on: act.on }]);
    }
  });

  it("nobody else, and a read-only seat, change nothing", () => {
    for (const h of [host("it"), host("manager"), host("hr", true)]) {
      expect(reduceWpsRoute(h, act)).toBe(h);
    }
  });

  it("the same route writes nothing; the start state is untouched", () => {
    const h = host("hr");
    expect(reduceWpsRoute(h, { ...act, to: "required" })).toBe(h);
    const s: WpsRouteSlice = WPS_ROUTE_INITIAL;
    expect(s.wpsRoute).toEqual({ chosen: null, log: [] });
  });
});

describe("the area", () => {
  it("is Setup, HR and the General manager, and not for IT", () => {
    const [a] = AREAS;
    expect(a).toMatchObject({ section: "setup", roles: ["hr", "gm"],
      noIt: true, route: { section: "setup", rest: ["wps-route"] } });
    expect(a?.label.ar).not.toBe("");
  });
});

describe("the catalogs", () => {
  it("English and Arabic have the same keys and placeholders", () => {
    const e = en.wpsroute as Record<string, string>;
    const a = ar.wpsroute as Record<string, string>;
    expect(Object.keys(a).sort()).toEqual(Object.keys(e).sort());
    const vars = (t: string): string[] =>
      (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(e)) {
      expect(vars(a[k] ?? "")).toEqual(vars(e[k] ?? ""));
      expect(`${e[k]} ${a[k]}`.toLowerCase()).not.toContain("approved");
    }
  });
});

describe("the explanation", () => {
  it("names the route and the people, and no amount", () => {
    const say = (k: string, v?: Record<string, string | number>) =>
      `${k}${v === undefined ? "" : JSON.stringify(v)}`;
    const x = routeExplain(say as never, "excluded", 31);
    expect(x.result.value).toEqual({ kind: "text",
      text: "wpsroute.excluded" });
    expect(x.inputs[1]?.value).toMatchObject({ kind: "count", n: 31 });
    expect(JSON.stringify(x)).not.toContain('"money"');
    expect(x.steps[1]?.text).toContain("wpsroute.xNo");
  });
});

function Probe() {
  const { state } = useDemo();
  return <p data-testid="chosen">{String(state.wpsRoute.chosen)}</p>;
}

function show(role: Role) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}><WpsRoute /><Probe /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const said = (k: keyof typeof en.wpsroute): string =>
  en.wpsroute[k].replace("{SalaryFile}", "Salary file")
    .replace("{salaryFile}", "salary file");

describe("the screen", () => {
  it("shows the route, saves a change and logs it", async () => {
    show("hr");
    expect(await screen.findByRole("heading", { level: 1,
      name: "Salary file route" })).toBeTruthy();
    const save = screen.getByRole("button", { name: "Save route" });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    const was = tenantRoute();
    const to = was === "required" ? "unconfirmed" : "required";
    fireEvent.click(screen.getByRole("radio",
      { name: new RegExp(`^${said(to)}`) }));
    expect((save as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(save);
    expect(screen.getByTestId("chosen").textContent).toBe(to);
    expect(screen.getByText(new RegExp(
      `changed the route from ${said(was)} to ${said(to)}`)))
      .toBeTruthy();
  });

  it("offers the explain drawer", async () => {
    show("gm");
    fireEvent.click(await screen.findByRole("button",
      { name: /Why this route/ }));
    expect((await screen.findAllByText(/October pay run/)).length)
      .toBeGreaterThan(0);
  });

  it("shows nothing to the IT manager", async () => {
    show("it");
    expect(await screen.findByTestId("chosen")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 1,
      name: "Salary file route" })).toBeNull();
  });
});
