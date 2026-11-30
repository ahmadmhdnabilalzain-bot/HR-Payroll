import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runApprovalId } from "../../src/demo/derive";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { DashboardExec } from "../../src/reports/screens/Dashboards";
import { PensionContributionsScreen }
  from "../../src/reports/pension/PensionReports";
import { Trend } from "../../src/reports/screens/Trend";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
// jsdom has no layout: give the charts a width to draw at.
class RO {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal("ResizeObserver", RO);
Object.defineProperty(HTMLElement.prototype, "clientWidth",
  { configurable: true, get: () => 800 });
vi.setConfig({ testTimeout: 120_000 });
const LONG = { timeout: 90_000 };
const run = runApprovalId(source.at({}))!;

const show = (ui: JSX.Element, approve?: string) => act(async () => {
  render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role="gm" {...(approve === undefined ? {} : { approve })}>
            {ui}
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });

afterEach(cleanup);

describe("Payroll trend, signed state (INS-12)", () => {
  it("reads one word for the run in the chart and in the table",
    async () => {
      await show(<Trend />, run);
      expect((await screen.findAllByText("Signed off", {}, LONG)).length)
        .toBeGreaterThan(1);
      expect(screen.queryByText("Waiting for sign-off")).toBeNull();
    });
  it("keeps the waiting word before anyone signs", async () => {
    await show(<Trend />);
    expect((await screen.findAllByText("Waiting for sign-off", {}, LONG))
      .length).toBeGreaterThan(0);
  });
});

describe("Executive dashboard, gross pay month on month (INS-01)", () => {
  it("plots gross from zero on an axis, not the change", async () => {
    await show(<DashboardExec />);
    const chart = await screen.findByRole("img",
      { name: /Gross pay by month, February to October/ }, LONG);
    expect(chart.querySelectorAll("rect[data-mark]").length).toBe(9);
    expect(chart.textContent).toContain("AED");
    expect(document.body.textContent).toContain("938,680.94");
  });
});

describe("Pension contributions, setting off (INS-04)", () => {
  it("sits in the page shell with a way to turn it on", async () => {
    await show(<PensionContributionsScreen />);
    const link = await screen.findByRole("link",
      { name: "Open Pay settings" }, LONG);
    expect(link.getAttribute("href")).toBe("#/paypolicy");
    expect(screen.getByRole("heading", { level: 1,
      name: "Pension contributions" })).toBeTruthy();
  });
});
