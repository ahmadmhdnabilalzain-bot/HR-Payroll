import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import { W } from "../../src/time/words";
import { TimeRouter } from "../../src/time/TimeRouter";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { DemoProvider } from "../../src/demo/state";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Geofence pages are refused by URL, not only hidden from the nav.
 * The router renders the "outside your view" page for a seat the
 * route list does not admit, so a deep link is turned away too.
 */
const WORK_SITES = ["work-sites"];
const CLOCK_LOG = ["clock-log"];
const NON_HR: Role[] = ["gm", "manager", "it", "employee"];
const NOT_TEAM: Role[] = ["it", "employee"];

function show(rest: string[], role: Role) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}><TimeRouter rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(cleanup);

describe("work sites page is refused by URL to non-HR seats", () => {
  for (const role of NON_HR) {
    it(`#/time-off/work-sites refuses ${role}`, async () => {
      const { container } = show(WORK_SITES, role);
      await screen.findByRole("heading", { name: W.outside });
      expect(container.textContent).toContain(W.outsideHelp);
      expect(container.textContent).not.toContain(W.area.today);
    });
  }

  it("#/time-off/work-sites opens for hr (control)", async () => {
    const { container } = show(WORK_SITES, "hr");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("heading", { name: W.outside })).toBeNull();
    expect(container.textContent).not.toContain(W.outside);
  });
});

describe("attendance log geo columns refused by URL outside TEAM", () => {
  for (const role of NOT_TEAM) {
    it(`#/time-off/clock-log refuses ${role}`, async () => {
      const { container } = show(CLOCK_LOG, role);
      await screen.findByRole("heading", { name: W.outside });
      expect(container.textContent).toContain(W.outsideHelp);
    });
  }
});
